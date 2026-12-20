/* Dictionnaire des symboles — Sylvergie
   Utilisé par le Scrying, l'Oniromancie et la Bibliomancie.
   Chaque entrée : [catégorie, nom affiché, mots à reconnaître (vide = le nom), mots-clés]
   Tu peux ajouter tes propres symboles depuis les pages (ils sont gardés dans le navigateur). */
(function () {
  "use strict";
  const BASE = [
    // Animaux
    ["Animaux", "Serpent", ["serpent", "vipère", "couleuvre", "reptile"], ["transformation", "guérison", "tentation", "énergie cachée"]],
    ["Animaux", "Chat", ["chat", "chatte", "chaton"], ["indépendance", "intuition", "mystère", "féminin"]],
    ["Animaux", "Chien", ["chien", "chienne", "chiot"], ["fidélité", "amitié", "protection", "loyauté"]],
    ["Animaux", "Loup", ["loup", "louve"], ["instinct", "liberté", "sauvagerie", "guide intérieur"]],
    ["Animaux", "Cheval", ["cheval", "chevaux", "jument", "étalon"], ["puissance", "liberté", "élan", "voyage"]],
    ["Animaux", "Oiseau", ["oiseau", "oiseaux", "plume"], ["liberté", "message", "élévation", "esprit"]],
    ["Animaux", "Corbeau", ["corbeau", "corneille"], ["message", "magie", "transformation", "présage"]],
    ["Animaux", "Hibou", ["hibou", "chouette"], ["sagesse", "secret", "nuit", "clairvoyance"]],
    ["Animaux", "Aigle", ["aigle", "rapace", "faucon"], ["vision", "pouvoir", "hauteur", "victoire"]],
    ["Animaux", "Papillon", ["papillon"], ["transformation", "légèreté", "renaissance", "âme"]],
    ["Animaux", "Araignée", ["araignée", "toile"], ["création", "patience", "piège", "destin tissé"]],
    ["Animaux", "Poisson", ["poisson"], ["abondance", "inconscient", "fertilité", "spiritualité"]],
    ["Animaux", "Ours", ["ours", "ourse"], ["force", "protection", "repli", "introspection"]],
    ["Animaux", "Cerf", ["cerf", "biche", "chevreuil"], ["noblesse", "renouveau", "nature", "douceur"]],
    ["Animaux", "Renard", ["renard"], ["ruse", "adaptation", "discrétion", "intelligence"]],
    ["Animaux", "Lion", ["lion", "lionne"], ["courage", "fierté", "autorité", "rayonnement"]],
    ["Animaux", "Souris", ["souris", "rat"], ["inquiétude", "petites pertes", "débrouillardise", "discrétion"]],
    ["Animaux", "Abeille", ["abeille", "ruche", "miel"], ["travail", "communauté", "douceur", "organisation"]],
    ["Animaux", "Dragon", ["dragon"], ["puissance", "gardien", "épreuve", "feu intérieur"]],
    ["Animaux", "Insectes", ["insecte", "mouche", "fourmi", "cafard"], ["petits soucis", "agacement", "multitude", "persévérance"]],
    ["Animaux", "Lapin", ["lapin", "lièvre"], ["fertilité", "peur", "chance", "vivacité"]],
    ["Animaux", "Tortue", ["tortue"], ["lenteur", "sagesse", "protection", "longévité"]],
    ["Animaux", "Grenouille", ["grenouille", "crapaud"], ["transformation", "purification", "renouveau"]],
    ["Animaux", "Baleine", ["baleine", "dauphin"], ["profondeur", "mémoire", "inconscient", "harmonie"]],
    ["Animaux", "Licorne", ["licorne"], ["pureté", "merveilleux", "rareté", "magie"]],

    // Nature
    ["Nature", "Arbre", ["arbre", "chêne", "branche", "racine"], ["croissance", "vie", "enracinement", "lignée"]],
    ["Nature", "Forêt", ["forêt", "sous-bois", "les bois"], ["inconscient", "mystère", "épreuve", "refuge"]],
    ["Nature", "Fleur", ["fleur", "bouquet", "pétale"], ["beauté", "éclosion", "amour", "éphémère"]],
    ["Nature", "Rose", ["rose", "roses"], ["amour", "passion", "secret", "beauté"]],
    ["Nature", "Montagne", ["montagne", "colline", "sommet"], ["obstacle", "ambition", "élévation", "défi"]],
    ["Nature", "Eau", ["eau", "lac", "étang", "source", "puits"], ["émotions", "purification", "inconscient", "vie"]],
    ["Nature", "Mer", ["mer", "océan", "vague", "plage"], ["inconscient", "immensité", "émotions profondes", "mouvement"]],
    ["Nature", "Rivière", ["rivière", "fleuve", "ruisseau", "torrent"], ["cours de la vie", "passage", "temps", "flux"]],
    ["Nature", "Pluie", ["pluie", "pleuvoir", "pleut"], ["purification", "tristesse", "fertilité", "apaisement"]],
    ["Nature", "Tempête", ["tempête", "orage", "éclair", "foudre", "tonnerre"], ["crise", "colère", "bouleversement", "libération"]],
    ["Nature", "Feu", ["feu", "flamme", "incendie", "brûler"], ["passion", "transformation", "destruction", "énergie"]],
    ["Nature", "Soleil", ["soleil"], ["réussite", "conscience", "vitalité", "clarté"]],
    ["Nature", "Lune", ["lune", "croissant"], ["intuition", "cycles", "féminin", "rêve"]],
    ["Nature", "Étoile", ["étoile", "ciel étoilé"], ["espoir", "guidance", "destin", "inspiration"]],
    ["Nature", "Nuage", ["nuage", "brume", "brouillard"], ["confusion", "rêverie", "passage", "voile"]],
    ["Nature", "Neige", ["neige", "glace", "gel", "hiver"], ["pause", "froideur", "pureté", "isolement"]],
    ["Nature", "Vent", ["vent", "souffle", "brise"], ["changement", "message", "esprit", "mouvement"]],
    ["Nature", "Pierre", ["pierre", "rocher", "caillou"], ["solidité", "permanence", "obstacle", "mémoire"]],
    ["Nature", "Cristal", ["cristal", "gemme", "diamant"], ["clarté", "pureté", "amplification", "valeur"]],
    ["Nature", "Grotte", ["grotte", "caverne", "souterrain"], ["refuge", "inconscient", "initiation", "retour à soi"]],
    ["Nature", "Désert", ["désert", "sable"], ["solitude", "épreuve", "dépouillement", "quête"]],
    ["Nature", "Jardin", ["jardin", "verger"], ["harmonie", "croissance", "âme cultivée", "paix"]],
    ["Nature", "Arc-en-ciel", ["arc-en-ciel", "arc en ciel"], ["promesse", "alliance", "espoir", "lien entre les mondes"]],
    ["Nature", "Terre", ["terre", "sol", "boue"], ["stabilité", "corps", "fertilité", "ancrage"]],
    ["Nature", "Graine", ["graine", "semence", "germe"], ["potentiel", "commencement", "patience", "promesse"]],
    ["Nature", "Fruit", ["fruit", "pomme", "récolte"], ["récompense", "fertilité", "aboutissement", "tentation"]],

    // Lieux et objets
    ["Lieux et objets", "Maison", ["maison", "chambre", "demeure"], ["soi", "psyché", "intimité", "famille"]],
    ["Lieux et objets", "Porte", ["porte", "portail", "seuil"], ["passage", "opportunité", "choix", "transition"]],
    ["Lieux et objets", "Clé", ["clé", "clef", "serrure"], ["solution", "secret", "accès", "pouvoir"]],
    ["Lieux et objets", "Fenêtre", ["fenêtre"], ["perspective", "ouverture", "regard", "espoir"]],
    ["Lieux et objets", "Escalier", ["escalier", "échelle", "marches"], ["progression", "ascension", "étapes", "descente en soi"]],
    ["Lieux et objets", "Pont", ["pont", "passerelle"], ["transition", "lien", "passage", "réconciliation"]],
    ["Lieux et objets", "Chemin", ["chemin", "route", "sentier", "rue"], ["destinée", "choix", "voyage", "direction"]],
    ["Lieux et objets", "Carrefour", ["carrefour", "croisement", "bifurcation"], ["choix", "décision", "tournant"]],
    ["Lieux et objets", "Labyrinthe", ["labyrinthe", "dédale"], ["confusion", "quête", "épreuve", "centre de soi"]],
    ["Lieux et objets", "Miroir", ["miroir", "reflet"], ["reflet", "vérité", "introspection", "double"]],
    ["Lieux et objets", "Livre", ["livre", "grimoire", "bibliothèque"], ["connaissance", "secret", "destin écrit", "mémoire"]],
    ["Lieux et objets", "Lettre", ["lettre", "message", "enveloppe"], ["nouvelle", "communication", "révélation"]],
    ["Lieux et objets", "Bougie", ["bougie", "chandelle", "lanterne"], ["lumière intérieure", "espoir", "prière", "veille"]],
    ["Lieux et objets", "Épée", ["épée", "couteau", "lame", "poignard"], ["séparation", "décision", "conflit", "vérité"]],
    ["Lieux et objets", "Anneau", ["anneau", "bague", "alliance"], ["engagement", "union", "cycle", "promesse"]],
    ["Lieux et objets", "Couronne", ["couronne", "roi", "reine"], ["pouvoir", "réussite", "accomplissement", "responsabilité"]],
    ["Lieux et objets", "Coupe", ["coupe", "calice", "verre", "graal"], ["réceptivité", "émotions", "sacré", "abondance"]],
    ["Lieux et objets", "Voiture", ["voiture", "conduire", "conduisais"], ["direction de vie", "contrôle", "avancée", "autonomie"]],
    ["Lieux et objets", "Bateau", ["bateau", "navire", "barque"], ["voyage intérieur", "traversée", "émotions", "aventure"]],
    ["Lieux et objets", "Train", ["train", "gare", "quai"], ["destin", "trajectoire", "occasion à saisir", "collectif"]],
    ["Lieux et objets", "Avion", ["avion", "aéroport"], ["ambition", "élévation", "évasion", "projet"]],
    ["Lieux et objets", "Argent", ["argent", "pièce", "trésor", "billet"], ["valeur", "échange", "sécurité", "estime de soi"]],
    ["Lieux et objets", "Église", ["église", "temple", "chapelle", "sanctuaire", "autel"], ["sacré", "spiritualité", "recueillement", "foi"]],
    ["Lieux et objets", "Tour", ["donjon", "une tour", "la tour", "haute tour"], ["isolement", "ambition", "élévation", "protection"]],
    ["Lieux et objets", "Mur", ["mur", "muraille", "barrière"], ["obstacle", "protection", "limite", "séparation"]],
    ["Lieux et objets", "École", ["école", "classe", "examen", "professeur"], ["apprentissage", "épreuve", "évaluation", "leçon de vie"]],
    ["Lieux et objets", "Cercle", ["cercle", "anneau de lumière"], ["unité", "protection", "cycle", "totalité"]],
    ["Lieux et objets", "Croix", ["croix"], ["épreuve", "carrefour", "foi", "équilibre"]],
    ["Lieux et objets", "Spirale", ["spirale", "tourbillon", "vortex"], ["évolution", "cycle", "énergie", "profondeur"]],
    ["Lieux et objets", "Masque", ["masque", "déguisement"], ["dissimulation", "rôle social", "persona", "secret"]],

    // Corps et personnes
    ["Corps et personnes", "Œil", ["œil", "oeil", "yeux", "regard"], ["clairvoyance", "conscience", "surveillance", "vérité"]],
    ["Corps et personnes", "Main", ["main", "mains"], ["action", "aide", "création", "don"]],
    ["Corps et personnes", "Dents", ["dent", "dents"], ["peur de perdre", "apparence", "transition", "vieillissement"]],
    ["Corps et personnes", "Cheveux", ["cheveux", "chevelure"], ["force", "vitalité", "identité", "séduction"]],
    ["Corps et personnes", "Sang", ["sang", "saigner"], ["vie", "énergie", "sacrifice", "lignée"]],
    ["Corps et personnes", "Visage", ["visage", "traits du visage"], ["identité", "rencontre", "émotion", "reconnaissance"]],
    ["Corps et personnes", "Bébé", ["bébé", "nourrisson", "naissance", "enfant"], ["nouveau départ", "innocence", "projet", "vulnérabilité"]],
    ["Corps et personnes", "Mère", ["mère", "maman"], ["protection", "origine", "soin", "nourriture affective"]],
    ["Corps et personnes", "Père", ["père", "papa"], ["autorité", "structure", "guide", "loi"]],
    ["Corps et personnes", "Inconnu", ["inconnu", "inconnue", "étranger", "étrangère"], ["part de soi ignorée", "nouveauté", "rencontre", "message"]],
    ["Corps et personnes", "Ancêtre", ["ancêtre", "grand-mère", "grand-père", "défunt", "défunte"], ["héritage", "mémoire", "sagesse", "lien avec le passé"]],
    ["Corps et personnes", "Ombre", ["ombre", "silhouette"], ["part cachée", "peur", "inconnu", "double"]],
    ["Corps et personnes", "Lumière", ["lumière", "halo", "lueur"], ["révélation", "guidance", "conscience", "protection"]],
    ["Corps et personnes", "Mort", ["mort", "morte", "mourir", "cercueil", "tombe", "cimetière"], ["fin", "transformation", "renouveau", "passage"]],
    ["Corps et personnes", "Mariage", ["mariage", "mariée", "marié", "noces"], ["union", "engagement", "intégration", "alliance"]],
    ["Corps et personnes", "Œuf", ["œuf", "oeuf"], ["naissance", "potentiel", "fertilité", "protection"]],

    // Actions (surtout pour les rêves)
    ["Actions", "Voler dans les airs", ["voler", "volais", "volait", "envol", "envoler", "planer"], ["liberté", "élévation", "dépassement", "lâcher les limites"]],
    ["Actions", "Tomber", ["tomber", "tombe", "tombais", "tombait", "tombé", "chute", "chuter"], ["perte de contrôle", "peur", "lâcher-prise", "remise en question"]],
    ["Actions", "Fuir", ["fuir", "fuyais", "fuite", "poursuivi", "poursuivie", "poursuite", "courir", "courais"], ["évitement", "peur", "problème non affronté", "urgence"]],
    ["Actions", "Nager", ["nager", "nage", "nageais", "nageait"], ["gestion des émotions", "aisance", "immersion"]],
    ["Actions", "Se noyer", ["noyer", "noyade", "noyais"], ["émotions débordantes", "submersion", "besoin d'aide"]],
    ["Actions", "Être perdu", ["perdu", "perdue", "égaré", "égarée"], ["incertitude", "recherche de sens", "transition"]],
    ["Actions", "Être nu", ["nu", "nue", "nudité"], ["vulnérabilité", "authenticité", "exposition", "vérité"]],
    ["Actions", "Être en retard", ["retard", "rater", "manquer le train"], ["peur de l'échec", "pression", "occasion"]],
    ["Actions", "Danser", ["danser", "danse", "dansais"], ["joie", "harmonie", "expression", "célébration"]],
    ["Actions", "Chanter", ["chanter", "chant", "chantais"], ["expression", "joie", "prière", "harmonie"]],

    // Couleurs
    ["Couleurs", "Blanc", ["blanc", "blanche"], ["pureté", "paix", "commencement", "lumière"]],
    ["Couleurs", "Noir", ["noir", "noire", "obscurité", "ténèbres"], ["mystère", "inconnu", "protection", "fin"]],
    ["Couleurs", "Rouge", ["rouge", "écarlate"], ["passion", "énergie", "danger", "vitalité"]],
    ["Couleurs", "Bleu", ["bleu", "bleue", "azur"], ["calme", "vérité", "spiritualité", "profondeur"]],
    ["Couleurs", "Vert", ["vert", "verte", "émeraude"], ["croissance", "guérison", "nature", "espoir"]],
    ["Couleurs", "Jaune", ["jaune"], ["intellect", "joie", "lumière", "communication"]],
    ["Couleurs", "Doré", ["doré", "dorée", "or pur"], ["réussite", "sacré", "valeur", "illumination"]],
    ["Couleurs", "Argenté", ["argenté", "argentée"], ["intuition", "lune", "reflet", "fluidité"]],
    ["Couleurs", "Violet", ["violet", "violette", "pourpre", "mauve"], ["spiritualité", "intuition", "transformation", "mystère"]],
    ["Couleurs", "Orange", ["orange", "orangé"], ["créativité", "enthousiasme", "chaleur", "sociabilité"]],
    ["Couleurs", "Gris", ["gris", "grise"], ["neutralité", "incertitude", "transition", "retenue"]],
    ["Couleurs", "Rose (couleur)", ["rosé", "rosée", "couleur rose"], ["tendresse", "amour", "douceur", "guérison du cœur"]],
  ].map(([cat, nom, termes, mots]) => ({ cat, nom, termes: termes.length ? termes : [nom], mots }));

  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[’']/g, " ");
  const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const CLE = "sylvergie_symboles_perso";

  function perso() {
    try { return JSON.parse(localStorage.getItem(CLE) || "[]"); } catch (_) { return []; }
  }
  function sauverPerso(l) {
    try { localStorage.setItem(CLE, JSON.stringify(l)); } catch (_) {}
  }
  function liste() {
    const p = perso().map(x => ({ cat: "Mes symboles", nom: x.nom, termes: [x.nom], mots: x.mots, perso: true }));
    const noms = new Set(p.map(x => norm(x.nom)));
    return p.concat(BASE.filter(b => !noms.has(norm(b.nom))));
  }
  // Trouve les symboles présents dans un texte (accents, majuscules et pluriels ignorés)
  function trouver(texte) {
    const t = " " + norm(texte) + " ";
    const res = [];
    liste().forEach(e => {
      for (const terme of e.termes) {
        const n = norm(terme).trim();
        if (!n) continue;
        const re = new RegExp("(^|[^a-z0-9])" + echapper(n) + "(s|x)?(?=[^a-z0-9]|$)");
        if (re.test(t)) { res.push(e); break; }
      }
    });
    return res;
  }
  function chercher(nom) {
    const n = norm(nom).trim();
    return liste().find(e => norm(e.nom) === n || e.termes.some(t => norm(t) === n)) || null;
  }
  function ajouter(nom, mots) {
    const l = perso().filter(x => norm(x.nom) !== norm(nom));
    l.push({ nom, mots });
    sauverPerso(l);
  }
  function retirer(nom) { sauverPerso(perso().filter(x => norm(x.nom) !== norm(nom))); }

  window.SYMBOLES = { liste, trouver, chercher, ajouter, retirer, norm };
})();
