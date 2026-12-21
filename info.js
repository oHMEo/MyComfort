/* Informations statiques, sans lecture de donnees metier. */
globalThis.OC_INFO = {
  sections: [
    ['Menu Confort', [
      'Le menu est plus compact. Retrouvez la liste des créances non soldées sur l’accueil, dans Transverse.',
      'Juste avant la palette, cochez « Protection pendant le chargement » pour bloquer les clics sous un voile tant que la roue bleue est visible. Cette option est désactivée par défaut.'
    ]],
    ['Développement des soldes', [
      'Depuis Opale Confort à l’accueil, consultez les pièces non soldées de plusieurs comptes. Filtres tiers et type de tiers, regroupement au choix et détail par pièce.'
    ]],
    ['Domiciliations YGTIDV', [
      'Ouvrir la visionneuse du justificatif lié GTIDOC. Le résultat RIB compare la domiciliation à la page affichée. Le résultat apparaît sous État. Un scan sans texte donne « À vérifier ».'
    ]],
    ['Prise en charge des DP', [
      'Le bandeau Critère de tri permet de classer par fournisseur ou montant TTC. Le contrôle IBAN apparaît sous la cellule de l’échéance active ou dans le bandeau si cette cellule est hors vue.'
    ]],
    ['Affichage et fenêtres', [
      'Cinq palettes : gris bleuté, contraste renforcé, sombre, lin et olive, sable et terracotta. Les deux palettes chaudes disposent d’un renforcement du contraste facultatif.',
      'Texte des tableaux en 12 ou 13 px ; contrastes, champs, titres et ligne active plus lisibles.',
      'Fenêtre active identifiée par son titre et son contour rouges.',
      'Fenêtres déplaçables et redimensionnables, aimantation facultative et dispositions ponctuelles.',
      'Dispositions enregistrées : application directe par leur nom dans Confort → Dispositions, gestion et pause par onglet. Positions, dimensions et séparateurs reconnus ; retour natif des fenêtres maximisées à leur taille normale. Les transactions restent à ouvrir manuellement.',
      'Raccourcis dans le bandeau principal, entre Travaux et Confort : liste des dispositions de l’onglet à appliquer directement, et bouton pause/play de la disposition active.',
      'Navigation latérale plus lisible et repères discrets lorsqu’une grille ou une pièce jointe peut défiler.'
    ]],
    ['Favoris du bandeau', [
      'Liste « Favoris Confort… » dans le bandeau, à côté des raccourcis de disposition : elle reprend les favoris du groupe « Confort » du menu Mes favoris (étoile du bandeau). Choisir un favori ouvre sa transaction par le champ mnémonique natif.',
      'Les favoris sont lus dans OP@LE ; mnémoniques et libellés restent seulement dans cet onglet, jusqu’à sa fermeture. Le menu Mes favoris peut s’ouvrir brièvement une fois pour cette lecture. Aucune donnée envoyée à l’extérieur.',
      'Confort → Favoris permet d’actualiser la liste depuis Mes favoris et de la relire.'
    ]],
    ['Établissement courant', [
      'Signature à droite de Confort, titre d’onglet RNE et nom, couleur et numéro OP@LE personnalisables dans Personnalisation. Réglages locaux par domaine, sphère et RNE.'
    ]],
    ['Liquidation des dépenses YGFAA', [
      'Cadres, titres centrés et espacements étendus aux variantes YGFAA de même masque, dont YGFAA3/4 ; anciennes positions de boutons retirées, dimensions natives conservées.',
      'Disposition native conservée : cadres allégés, informations essentielles accentuées, grilles secondaires plus discrètes et boutons harmonisés. Repères informatifs TTC adoucis ; visionneuse inchangée.'
    ]],
    ['Accueil YMENACC', [
      'CJOBU, juste avant la cloche, ouvre directement la consultation des travaux.',
      'Accueil ordonnateur et comptable en Marianne si disponible. Compteurs à zéro atténués, tâches en attente renforcées et survol par domaine.',
      'Boutons inférieurs plus compacts, avec une hauteur adaptée aux libellés longs.',
      'Organisation native des autres menus conservée ; retour à l’affichage natif si la structure de l’accueil n’est pas reconnue.',
      'Panneau inférieur redimensionnable et grille native conservée.'
    ]],
    ['Créances non soldées YCCPIE0', [
      'PDF allégé en Helvetica standard, sans fichier de police ajouté ; accents français conservés, caractères non représentables signalés avec possibilité d’utiliser le CSV.',
      'CSV et PDF exportent le dossier de chaque pièce avec GSM et courriel du tiers associé, lus par lots à l’adresse portée par la pièce. Progression et annulation ; résultat périmé ou tronqué refusé. PDF A3 paysage et CSV compatible Excel, créés localement sans service externe.',
      'Fiche élève est disponible dans toutes les fenêtres YCCPIE0, y compris celles ouvertes nativement, et dans les fenêtres YGPIE et YGPIE1. Elle ouvre YIDELEVE depuis le tiers principal de la pièce courante, avec vérification exacte du numéro. Les fiches déjà ouvertes restent intactes.',
      'Soldes mis en évidence et montants en italique, uniquement dans la vue Confort YCCPIE0.',
      'Encart sous Transverse disponible dans les sphères comptable et ordonnateur, placé après les actions natives du profil.',
      'Depuis Transverse : choix de période et de comptes, recherche des dossiers puis cases à cocher pour restreindre la recherche native aux dossiers retenus. Pièces non soldées avec dossier uniquement ; aucune liste comptable créée.',
      'Résultat refusé à partir du plafond de 2 500 pièces ou en cas de résultat incomplet. Réduire le périmètre avant de reprendre.'
    ]],
    ['Navigation et tableaux', [
      'Sélection des établissements autorisés depuis leur numéro dans le bandeau supérieur.',
      'Affichage et ordre des colonnes mémorisés localement par transaction, avec remise à zéro possible.',
      'En consultation, OP@LE charge et affiche lui-même les lignes des grilles.'
    ]],
    ['Situations de dépenses et de recettes', [
      'Recherche compacte avec accès aux critères complémentaires.',
      'Graphique proposé à l’ouverture, sur toute la largeur sous les tableaux ; onglets de choix conservés.',
      'Boutons pour développer ou replier la hiérarchie CGR, sans développement automatique.',
      'Séparateurs ajustables, repères de lecture et montants disponibles colorés selon leur signe.'
    ]],
    ['Relevé de compte des tiers — YCRCPT', [
      'Boutons Exercice et Tous exercices avec actualisation de la recherche.',
      'Filtre de lecture des pièces non soldées, soldes mis en évidence et montants plus discrets.',
      'Repères discrets pour les échéances et synthèse des pièces affichées.'
    ]],
    ['Pièces non soldées — YGPIE1', [
      'Analyse locale avec choix exclusif Tiers principal ou Tiers responsable (tiers associé), et modes Débit ET crédit ou Plusieurs pièces.',
      'Bouton Fiche élève sur la pièce courante : YIDELEVE s’ouvre après vérification exacte du numéro.',
      'Choix des comptes et dossiers présents dans la recherche, y compris Sans dossier, appliqué avant les critères. Les pièces sans responsable renseigné sont exclues du mode responsable et comptées. Groupes et totaux débit/crédit séparés.',
      'Afficher ces tiers dans YGPIE1 applique la liste des tiers retenus dans le filtre natif avec && et un tri temporaire par tiers.',
      'Filtres graphiques par critère et par tiers, recherche locale et accès aux comptes/dossiers. Blocs colorés uniquement pendant l’analyse appliquée, même sur les pages de colonnes supplémentaires.',
      'Voir dans OP@LE isole un tiers. Retour à ma recherche restitue les filtres, le tri et la pièce courante initiale, même après la renumérotation des lignes par OP@LE.',
      'Chargement natif complet des données calculées avant analyse, avec progression ; contenu des lignes rafraîchi sans sélection/désélection. Un intitulé non confirmé ou contradictoire est signalé sans bloquer le filtrage par numéro de tiers. Aucun nom arbitraire n’est affiché.',
      'Après rapprochement natif, relecture automatique des soldes et des pièces encore présentes, sans modifier la sélection ni le filtre. Couleurs des tiers conservées ; sélections multiples visibles. Un changement de recherche, de filtre, de tri ou d’identité inconnue demande une nouvelle analyse. Les changements d’intitulés actualisent leur signalement sans bloquer les groupes. Aucun rapprochement automatique et aucune donnée métier mémorisée durablement.'
    ]],
    ['Pièces jointes et champs', [
      'Zoom par Ctrl + molette et Ctrl +/− ; Ctrl+0 ajuste la largeur.',
      'Déplacement du document agrandi par clic maintenu, boutons de lecture et navigation entre pages.',
      'GTIDOC adapté au panneau quelle que soit la transaction d’origine, y compris depuis une domiciliation bancaire ; séparateurs libres.',
      'Lecture des IBAN par groupes de quatre au survol ou à la sélection.',
      'Champs bancaires plus lisibles dans YGTID2 et YGTIDV ; boutons réagencés dans YGFAA3 et YGFAA4 ; repères d’état dans la prise en charge des dépenses YGSMF1QS.'
    ]]
  ],
  open(returnFocus) {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = ':host{all:initial}*{box-sizing:border-box}dialog{width:min(680px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;margin:auto;padding:0;border:1px solid var(--oc-border,#839bb1);border-radius:10px;background:var(--oc-surface,#fff);color:var(--oc-text,#20374c);font:13px/1.5 system-ui,sans-serif}dialog::backdrop{background:#0007}header{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;background:var(--oc-surface,#fff);border-bottom:1px solid var(--oc-border,#cfdbe6)}h2{font-size:17px;margin:0}button{padding:5px 10px;border:1px solid var(--oc-border,#839bb1);border-radius:4px;background:var(--oc-surface,#fff);color:inherit;cursor:pointer;font:inherit}button:focus-visible{outline:2px solid var(--oc-accent,#1970b5);outline-offset:2px}.body{padding:4px 20px 18px}h3{font-size:14px;margin:18px 0 6px}ul{margin:0;padding-left:20px}li+li{margin-top:4px}.privacy{border-top:1px solid var(--oc-border,#cfdbe6);margin-top:20px;padding-top:12px;color:var(--oc-muted,#5a7186)}';
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Liste des modifications OP@LE Confort');
    const header = document.createElement('header');
    const title = document.createElement('h2'); title.textContent = 'Liste des modifications';
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Fermer';
    header.append(title, close);
    const body = document.createElement('div'); body.className = 'body';
    const intro = document.createElement('p');
    intro.textContent = 'Les améliorations d’OP@LE Confort s’appliquent selon les écrans et les fonctionnalités disponibles pour votre profil.';
    body.append(intro);
    this.sections.forEach(([name, items]) => {
      const heading = document.createElement('h3'); heading.textContent = name;
      const list = document.createElement('ul');
      items.forEach(text => { const item = document.createElement('li'); item.textContent = text; list.append(item); });
      body.append(heading, list);
    });
    const privacy = document.createElement('p'); privacy.className = 'privacy';
    privacy.textContent = 'Les préférences d’affichage restent sur votre navigateur. L’extension ne transmet aucune donnée métier à un service externe et n’enregistre aucune opération comptable. Les boutons et règles métier restent ceux d’OP@LE.';
    body.append(privacy); dialog.append(header, body); root.append(style, dialog);
    document.documentElement.append(host);
    const finish = () => { host.remove(); returnFocus?.focus(); };
    dialog.addEventListener('close', finish, { once: true });
    close.addEventListener('click', () => dialog.close());
    root.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
    dialog.showModal(); close.focus();
  }
};
