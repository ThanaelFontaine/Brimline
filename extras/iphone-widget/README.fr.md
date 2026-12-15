# Widget iPhone de Brimline

*[English version](README.md)*

Un grand widget pour l'écran d'accueil de l'iPhone : une ligne par compte, comme dans la fenêtre de Brimline. Pour chaque compte : sa couleur, son nom (le libellé des Réglages, sinon l'adresse), la session de 5 heures et la semaine avec leur jauge et leur pourcentage, et en dessous l'heure où la limite la plus serrée repart. Clair et sombre suivent l'iPhone.

<p align="center">
  <img src="../../docs/images/iphone-widget-fr-light.png" width="300" alt="Le widget en mode clair : six comptes, chacun avec ses jauges Session 5 h et Semaine (chiffres inventés)">
  <img src="../../docs/images/iphone-widget-fr-dark.png" width="300" alt="Le même widget en mode sombre">
</p>

## Comment ça marche

1. Sur le Mac, `export.sh` lit le cache de Brimline (`brimline status --json`, sans Trousseau ni jeton, sans requête vers un fournisseur) et écrit un petit fichier, `brimline-widget.json`, dans le dossier iCloud Drive de l'app **Scriptable**. Un LaunchAgent le relance toutes les 5 minutes.
2. Sur l'iPhone, le script `Brimline.js` de Scriptable lit ce fichier et dessine le widget. Il ne lit rien d'autre et n'envoie rien.

Le fichier ne garde que ce que le widget montre : fournisseur, nom, adresse, état, limites et heures de remise à zéro. Ni identifiant, ni dossier, ni chemin (ils portent le nom du compte macOS), ni organisation. Les comptes masqués dans Brimline n'y sont pas. Il passe par ton iCloud Drive, comme tout fichier de ce dossier.

## Installer

Il faut Brimline sur le Mac (la commande `~/.local/bin/brimline`), et le même compte iCloud sur le Mac et l'iPhone, avec iCloud Drive allumé.

1. **Sur l'iPhone**, installe [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) (gratuit) et ouvre-le une fois, iCloud allumé dans ses réglages.
2. **Sur le Mac**, depuis le dépôt Brimline :

   ```bash
   extras/iphone-widget/install.sh
   ```

   Le script écrit les chiffres une première fois, puis installe le LaunchAgent `eu.thanaelfontaine.brimline.widget` (toutes les 5 minutes). S'il dit qu'il ne trouve pas le dossier de Scriptable, attends qu'iCloud l'ait amené sur le Mac (`~/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents`), puis relance.
3. **Mets le script dans Scriptable** : copie `Brimline.js` dans ce même dossier iCloud (`cp extras/iphone-widget/Brimline.js ~/Library/Mobile\ Documents/iCloud~dk~simonbs~Scriptable/Documents/`). Il apparaît dans Scriptable sous le nom « Brimline ». Lance-le une fois dans l'app pour voir l'aperçu.
4. **Ajoute le widget** : appui long sur l'écran d'accueil, **Modifier**, **Ajouter un widget**, Scriptable, la **grande** taille. Puis appui long sur le widget, **Modifier le widget**, Script : **Brimline**.

## À savoir

- **Le Mac doit être allumé et Brimline ouvert** pour que les chiffres avancent. L'heure d'écriture est en haut du widget ; au-delà de 30 minutes elle devient « Mac il y a 2 h », en ambre.
- **iOS choisit quand le widget se redessine.** Le script demande 5 minutes, iOS peut attendre plus. Toucher le widget ouvre Scriptable et rafraîchit.
- **Plus de 7 comptes** : les lignes passent sur une seule ligne chacune (sans l'heure de remise à zéro), jusqu'à 12 ; au-delà, « et N de plus ».
- **Colonnes** : à gauche la fenêtre courte (session de 5 h, sinon le jour), à droite la longue (la semaine, sinon la semaine par modèle la plus serrée, sinon le mois ou une autre période). « · » veut dire qu'il n'y a pas ce chiffre.
- **Désinstaller** : `extras/iphone-widget/install.sh --uninstall`, puis retire le widget.
- Si le Mac refuse l'écriture dans iCloud Drive depuis le LaunchAgent, le motif est dans `~/Library/Logs/brimline-widget.log`.
