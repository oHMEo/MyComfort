# Journal des modifications : OP@LE Confort, variante « Mocha »

Ce document décrit les modifications apportées à l'extension Firefox **OP@LE Confort** (auteur : FaSyl, licence MPL 2.0), à partir de la version d'origine **1.1.7**.

Les entrées sont classées de la plus récente à la plus ancienne.

## Vue d'ensemble

|Version|Objet|Palettes concernées|
|-|-|-|
|1.1.11|Boutons d'en-tête espacés, liste des colonnes lisible, cases à cocher, ligne active avec texte sombre|Tous (boutons), Mocha et Sombre (liste des colonnes), Mocha (le reste)|
|1.1.10|Surbrillance renforcée des lignes sélectionnées|Mocha|
|1.1.9|Texte lisible dans les listes déroulantes (LoV)|Mocha et Sombre|
|1.1.8|Introduction du thème Mocha|Mocha|

## 1.1.11 : espacement des boutons, listes, cases à cocher et ligne active

Cette version regroupe quatre améliorations.

### Espacement des boutons d'en-tête de fenêtre

* Marges ajoutées sur les boutons d'en-tête des fenêtres, pour toutes les fenêtres, y compris celles ouvertes plus tard :

  * `reduce` : `0 2px 0 2px`
  * `full` : `0 2px 0 0`
  * `close` : `0 5px 0 0`
* La règle est dans la partie commune du CSS, donc elle s'applique à **tous les thèmes**.

### Liste des colonnes lisible

* Le texte de la liste des champs proposés par « LISTE DES COLONNES » (`ul.select-ul.resultSearchColumn`) passe en bleu-gris foncé `#243447`. Cette liste a un fond clair, donc le texte clair était illisible.
* Sont exclus de la règle l'élément en surbrillance (`is-selected`) et l'élément survolé.
* Palettes concernées : Mocha et Sombre.

### Cases à cocher des tableaux

* La case « tout cocher » (`.grid\_\_side-header`) prend la couleur Peach `#fab387`, avec un contour jaune pâle `#f9e2af` et un halo orangé de 3 px. Elle se distingue ainsi des cases de lignes. Ses couleurs se règlent avec `--oc-check-all` et `--oc-check-all-edge`.
* La colonne des cases de lignes (`.grid\_\_side-body`) remplace le gris d'origine d'Op@le par les couleurs des lignes de données : `#313244` sur les lignes impaires et `#292a3d` sur les paires.
* Les lignes cochées de cette colonne reprennent le fond de sélection `--oc-row-selected` (`#2a4f9a`).
* Palette concernée : Mocha.

### Ligne active avec texte sombre

* Sur la ligne active (`tr.table--current`, ou ligne contenant la cellule active) non sélectionnée, le fond est fixé à `#b9d6ee` et le texte passe à `#1e1e2e`.
* Les montants négatifs de cette ligne sont en rouge foncé `#a8123c`, lisible sur fond clair.
* Sont exclus : les lignes sélectionnées, la cellule active en saisie, et les cellules en erreur ou en avertissement.
* Les couleurs se règlent avec les variables `--oc-row-active`, `--oc-row-active-text` et `--oc-row-active-negative`.
* Palette concernée : Mocha.

Fichiers modifiés : `theme.js`, `manifest.json` (version 1.1.11).

## 1.1.10 : surbrillance des lignes sélectionnées

* Fond `#2a4f9a` (au lieu de `#45475a`), liseré bleu clair `#89b4fa` de 5 px à gauche de la ligne, texte `#f5f7ff`.
* Les montants négatifs, les cellules en erreur ou en avertissement et la cellule active gardent leurs couleurs.
* La couleur se règle avec la variable `--oc-row-selected`.
* Palette concernée : Mocha.
* Fichiers modifiés : `theme.js`, `manifest.json` (version 1.1.10).

## 1.1.9 : texte lisible dans les listes déroulantes (LoV)

* Texte en bleu-gris foncé `#243447` dans les fenêtres de liste à fond clair (par exemple « Tiers par établissement »), pour le titre, les en-têtes de colonnes et les cellules. Les numéros de ligne sont en gris `#5a6b7d`.
* Les cellules des tableaux principaux à fond foncé ne changent pas.
* Palettes concernées : Mocha et Sombre.
* Fichiers modifiés : `theme.js`, `manifest.json` (version 1.1.9).

## 1.1.8 : introduction du thème Mocha

* Ajout d'un thème sombre doux, « Mocha (sombre doux) », inspiré de Catppuccin Mocha. Il est construit à partir de la palette Sombre existante, avec de nouvelles valeurs de couleur : fond `#1e1e2e`, texte `#cdd6f4`, accent `#89b4fa`.
* Le thème devient sélectionnable dans la liste des palettes de l'extension.
* Fichiers modifiés :

  * `theme.js` : ajout de la palette `mocha`.
  * `settings.js` : `mocha` ajouté à la liste des palettes acceptées.
  * `popup.html` : ajout de l'option « Mocha (sombre doux) » dans le menu.
  * `inpage.js` : ajout de `mocha` dans la liste des noms de palettes.
  * `manifest.json` : version 1.1.8.

## Notes valables pour toutes les versions

* Aucun autre fichier n'a été modifié, dont `content.js`, `ygpie1.js` et `ygpie1-model.js`.
* Les fichiers de signature de Mozilla (dossier `META-INF` et `SHA256SUMS.txt`) sont absents des archives : ils sont invalidés par les modifications.
* Les modifications ont été testées sur plusieurs écrans d'Op@le (dont YGPIE1), mais pas sur tous.

