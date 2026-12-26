"""The secret scan (scripts/scan_secrets.sh): a planted fake secret makes it fail, and
.gitleaksignore only names single findings.

The scan tests need gitleaks: the one of GITLEAKS=<path> (the Checks workflow sets it in the job
that installs it), else the one of PATH; without any, they are skipped."""
import os
import re
import secrets
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "scan_secrets.sh"
GITLEAKS = os.environ.get("GITLEAKS") or shutil.which("gitleaks")
FINGERPRINT = re.compile(r"^[0-9a-f]{40}:[^:*]+:[a-z0-9-]+:[0-9]+$")
FOUND = 3


def planted():
    """A line holding a fake GitHub token, made at run time so that no file of the repository holds one."""
    return f'token = "gh{"p"}_{secrets.token_hex(18)}"\n'


class Repo:
    def __init__(self, folder):
        self.root = Path(folder) / "repo"
        self.root.mkdir()
        self.git("init", "-q", "-b", "main")
        self.commit("base", {"README.md": "fine\n"})

    def git(self, *args):
        options = ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"]
        subprocess.run(["git", *options, *args], cwd=self.root, check=True, capture_output=True)

    def commit(self, message, files):
        for name, text in files.items():
            if text is None:
                (self.root / name).unlink()
            else:
                (self.root / name).write_text(text, encoding="utf-8")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def scan(self):
        return subprocess.run(["sh", str(SCRIPT), GITLEAKS, str(self.root)], capture_output=True, text=True)


class IgnoreListTest(unittest.TestCase):
    def test_each_ignored_finding_is_named_with_its_commit_file_rule_and_line(self):
        lines = (ROOT / ".gitleaksignore").read_text(encoding="utf-8").split("\n")
        entries = [line for line in lines if line.strip() and not line.startswith("#")]
        self.assertEqual([e for e in entries if not FINGERPRINT.match(e)], [])


@unittest.skipUnless(GITLEAKS, "gitleaks is not installed")
class ScanTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.repo = Repo(folder.name)

    def pull_request(self, *commits):
        """The shape the CI checks out: a merge commit of the branch of a pull request into main."""
        self.repo.git("switch", "-q", "-c", "branch")
        for files in commits:
            self.repo.commit("change", files)
        self.repo.git("switch", "-q", "main")
        self.repo.git("merge", "-q", "--no-ff", "-m", "merge", "branch")

    def assert_found(self):
        out = self.repo.scan()
        self.assertEqual(out.returncode, FOUND, out.stdout + out.stderr)
        self.assertIn("github-pat", out.stdout)
        self.assertNotIn("ghp_", out.stdout + out.stderr)

    def test_a_pull_request_without_a_secret_passes(self):
        self.pull_request({"a.txt": "fine\n"})
        out = self.repo.scan()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)

    def test_a_secret_in_a_pull_request_fails(self):
        self.pull_request({"a.txt": planted()})
        self.assert_found()

    def test_a_secret_removed_by_a_later_commit_still_fails(self):
        self.pull_request({"a.txt": planted()}, {"a.txt": None})
        self.assert_found()

    def test_a_secret_added_by_a_merge_commit_itself_fails(self):
        self.repo.git("switch", "-q", "-c", "branch")
        self.repo.commit("change", {"a.txt": "fine\n"})
        self.repo.git("switch", "-q", "main")
        self.repo.git("merge", "-q", "--no-ff", "--no-commit", "branch")
        self.repo.commit("merge", {"b.txt": planted()})
        self.assert_found()

    def test_neither_a_comment_nor_a_config_file_of_the_pull_request_hides_a_secret(self):
        config = "[extend]\nuseDefault = true\n[allowlist]\npaths = ['''.*''']\n"
        self.pull_request({"a.txt": planted().rstrip() + " # gitleaks:allow\n", ".gitleaks.toml": config})
        self.assert_found()


if __name__ == "__main__":
    unittest.main()
