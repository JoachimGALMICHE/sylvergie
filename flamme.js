/* Moteur commun des pages de flamme — Sylvergie
   Chaque page définit window.FLAMME = { id, titre, sousTitre, couleur, voies: [...] }
   Les fiches sont enregistrées dans le navigateur (IndexedDB). */
(function () {
  "use strict";
  const C = window.FLAMME;
  const DIFFICULTES = {
    simple: "Simple",
    intermediaire: "Intermédiaire",
    difficile: "Difficile",
  };

  if (C.couleur) document.documentElement.style.setProperty("--flamme", C.couleur);
  document.title = "Sylvergie — " + C.titre;

  /* ---------- Base de données ---------- */
  const dbPromesse = new Promise((ok, ko) => {
    const r = indexedDB.open("sylvergie", 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("fiches")) {
        const s = db.createObjectStore("fiches", { keyPath: "id" });
        s.createIndex("flamme", "flamme");
      }
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });

  function requete(mode, action) {
    return dbPromesse.then(db => new Promise((ok, ko) => {
      const t = db.transaction("fiches", mode);
      const r = action(t.objectStore("fiches"));
      t.oncomplete = () => ok(r ? r.result : undefined);
      t.onerror = () => ko(t.error);
    }));
  }
  const chargerFiches = () => requete("readonly", s => s.index("flamme").getAll(C.id));
  const enregistrerFiche = f => requete("readwrite", s => s.put(f));
  const supprimerFiche = id => requete("readwrite", s => s.delete(id));

  /* ---------- État ---------- */
  let fiches = [];
  const depuisAdresse = decodeURIComponent(location.hash.slice(1));
  let voieActive = C.voies.includes(depuisAdresse) ? depuisAdresse : C.voies[0];
  let ficheOuverte = null;

  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const ICONE_FLAMME =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="reflet" cx="36%" cy="32%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="currentColor"/><circle cx="50" cy="50" r="40" fill="url(#reflet)"/></svg>';

  /* ---------- En-tête de page ---------- */
  $("#titre").textContent = C.titre;
  $("#sous-titre").textContent = C.sousTitre || "";
  $("#icone").innerHTML = ICONE_FLAMME;
  $("#icone svg").style.color = "var(--flamme)";

  /* ---------- Affichage ---------- */
  function afficherVoies() {
    const zone = $("#voies");
    zone.innerHTML = "";
    C.voies.forEach(v => {
      const b = el("button", "voie" + (v === voieActive ? " active" : ""));
      b.type = "button";
      b.append(el("span", null, v), el("span", "compte", fiches.filter(f => f.voie === v).length));
      b.addEventListener("click", () => {
        voieActive = v;
        history.replaceState(null, "", "#" + encodeURIComponent(v));
        afficherTout();
      });
      zone.appendChild(b);
    });
  }

  function badgeDifficulte(d) {
    return el("span", "badge " + d, DIFFICULTES[d] || d);
  }

  function visuel(f) {
    const v = el("div", "visuel");
    if (f.image) {
      const img = el("img");
      img.src = f.image;
      img.alt = "";
      img.loading = "lazy";
      v.appendChild(img);
    } else {
      const vide = el("div", "vide-visuel");
      vide.innerHTML = ICONE_FLAMME;
      vide.style.color = "var(--flamme)";
      v.appendChild(vide);
    }
    return v;
  }

  function afficherGrille() {
    const grille = $("#grille");
    grille.innerHTML = "";
    const recherche = $("#recherche").value.trim().toLowerCase();
    const filtre = $("#filtre-difficulte").value;
    const liste = fiches
      .filter(f => f.voie === voieActive)
      .filter(f => !filtre || f.difficulte === filtre)
      .filter(f => !recherche || f.nom.toLowerCase().includes(recherche))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

    if (!liste.length) {
      const m = el("div", "message-vide");
      const total = fiches.filter(f => f.voie === voieActive).length;
      m.append(el("p", null, total
        ? "Aucune fiche ne correspond à ta recherche."
        : `Aucune fiche pour « ${voieActive} » pour l'instant.`));
      if (!total) {
        const b = el("button", "btn principal", "Créer la première fiche");
        b.type = "button";
        b.addEventListener("click", () => ouvrirFormulaire());
        m.append(b);
      }
      grille.appendChild(m);
      return;
    }

    liste.forEach(f => {
      const c = el("button", "carte");
      c.type = "button";
      const corps = el("div", "corps");
      const meta = el("div", "meta");
      meta.append(badgeDifficulte(f.difficulte));
      if (f.duree) meta.append(el("span", "badge", "⏳ " + f.duree));
      if (f.etapes && f.etapes.length) meta.append(el("span", "badge", f.etapes.length + " étape" + (f.etapes.length > 1 ? "s" : "")));
      corps.append(el("h3", null, f.nom), meta);
      c.append(visuel(f), corps);
      c.addEventListener("click", () => ouvrirFiche(f));
      grille.appendChild(c);
    });
  }

  function afficherTout() {
    afficherVoies();
    afficherGrille();
    $("#nouvelle").textContent = "+ Nouvelle fiche";
  }

  /* ---------- Fiche (lecture) ---------- */
  function section(titre, contenu) {
    const s = el("section");
    s.append(el("h4", null, titre), contenu);
    return s;
  }

  function ouvrirFiche(f) {
    ficheOuverte = f;
    const zone = $("#contenu-fiche");
    zone.innerHTML = "";
    if (f.image) {
      const d = el("div", "image-fiche");
      const img = el("img");
      img.src = f.image;
      img.alt = f.nom;
      d.appendChild(img);
      zone.appendChild(d);
    }
    zone.append(el("h2", null, f.nom));
    const meta = el("div", "meta");
    meta.append(el("span", "badge", f.voie), badgeDifficulte(f.difficulte));
    if (f.duree) meta.append(el("span", "badge", "⏳ " + f.duree));
    zone.append(meta);

    if (f.prerequis) zone.append(section("Prérequis", el("p", "texte", f.prerequis)));
    if (f.description) zone.append(section("Histoire et culture", el("p", "texte", f.description)));
    if (f.etapes && f.etapes.length) {
      const ol = el("ol", "etapes");
      f.etapes.forEach(t => ol.append(el("li", null, t)));
      zone.append(section("Étapes", ol));
    }
    if (f.pratique) {
      const lignes = f.pratique.split("\n").map(l => l.trim()).filter(Boolean);
      let contenu;
      if (lignes.length > 1) {
        contenu = el("ol");
        lignes.forEach(l => contenu.append(el("li", null, l.replace(/^\d+[.)-]\s*/, ""))));
      } else {
        contenu = el("p", "texte", f.pratique);
      }
      zone.append(section("Comment essayer", contenu));
    }
    $("#fenetre-fiche").showModal();
    $("#fenetre-fiche").scrollTop = 0;
  }

  $("#fermer-fiche").addEventListener("click", () => $("#fenetre-fiche").close());
  $("#modifier-fiche").addEventListener("click", () => {
    $("#fenetre-fiche").close();
    ouvrirFormulaire(ficheOuverte);
  });
  $("#supprimer-fiche").addEventListener("click", async () => {
    if (!ficheOuverte) return;
    if (!confirm(`Supprimer définitivement la fiche « ${ficheOuverte.nom} » ?`)) return;
    await supprimerFiche(ficheOuverte.id);
    fiches = fiches.filter(f => f.id !== ficheOuverte.id);
    $("#fenetre-fiche").close();
    afficherTout();
  });

  /* ---------- Formulaire (création / modification) ---------- */
  const form = $("#formulaire");
  let imageEnCours = null;

  const selectVoie = form.elements.voie;
  C.voies.forEach(v => selectVoie.append(new Option(v, v)));

  /* Éditeur d'étapes (seulement si la page en contient un) */
  const editeurEtapes = (function () {
    const zone = document.getElementById("etapes-editeur");
    if (!zone) return null;
    const liste = el("ol", "etapes-liste");
    const ajouter = el("button", "btn", "+ Ajouter une étape");
    ajouter.type = "button";
    zone.append(liste, ajouter);

    function renumeroter() {
      [...liste.children].forEach((li, i) => {
        li.querySelector(".numero").textContent = i + 1;
        li.querySelector("textarea").setAttribute("aria-label", "Étape " + (i + 1));
      });
    }
    function ajusterHauteur(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }
    function ligne(texte) {
      const li = el("li", "etape-ligne");
      const num = el("span", "numero");
      const t = el("textarea");
      t.rows = 1;
      t.value = texte || "";
      t.placeholder = "Décris cette étape…";
      t.addEventListener("input", () => ajusterHauteur(t));
      t.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const n = ligne("");
          li.after(n);
          renumeroter();
          n.querySelector("textarea").focus();
        }
      });
      const outils = el("span", "etape-outils");
      const bouton = (txt, titre, action) => {
        const b = el("button", "mini", txt);
        b.type = "button";
        b.title = titre;
        b.setAttribute("aria-label", titre);
        b.addEventListener("click", action);
        outils.append(b);
      };
      bouton("↑", "Monter", () => { if (li.previousElementSibling) { li.previousElementSibling.before(li); renumeroter(); } });
      bouton("↓", "Descendre", () => { if (li.nextElementSibling) { li.nextElementSibling.after(li); renumeroter(); } });
      bouton("✕", "Supprimer l'étape", () => {
        li.remove();
        if (!liste.children.length) liste.append(ligne(""));
        renumeroter();
      });
      li.append(num, t, outils);
      requestAnimationFrame(() => ajusterHauteur(t));
      return li;
    }
    ajouter.addEventListener("click", () => {
      const n = ligne("");
      liste.append(n);
      renumeroter();
      n.querySelector("textarea").focus();
    });
    return {
      remplir(etapes) {
        liste.innerHTML = "";
        (etapes.length ? etapes : [""]).forEach(t => liste.append(ligne(t)));
        renumeroter();
      },
      lire() {
        return [...liste.querySelectorAll("textarea")].map(t => t.value.trim()).filter(Boolean);
      },
    };
  })();

  function majApercu() {
    const a = $("#apercu");
    a.innerHTML = "";
    if (!imageEnCours) return;
    const img = el("img");
    img.src = imageEnCours;
    img.alt = "Aperçu";
    const retirer = el("button", "btn danger", "Retirer l'image");
    retirer.type = "button";
    retirer.addEventListener("click", () => {
      imageEnCours = null;
      form.elements.image.value = "";
      majApercu();
    });
    a.append(img, retirer);
  }

  function ouvrirFormulaire(f) {
    form.reset();
    form.dataset.id = f ? f.id : "";
    $("#titre-formulaire").textContent = f ? "Modifier la fiche" : "Nouvelle fiche";
    form.elements.nom.value = f ? f.nom : "";
    form.elements.voie.value = f ? f.voie : voieActive;
    form.elements.difficulte.value = f ? f.difficulte : "simple";
    form.elements.duree.value = f ? f.duree || "" : "";
    form.elements.prerequis.value = f ? f.prerequis || "" : "";
    if (form.elements.description) form.elements.description.value = f ? f.description || "" : "";
    if (form.elements.pratique) form.elements.pratique.value = f ? f.pratique || "" : "";
    if (editeurEtapes) editeurEtapes.remplir(f && f.etapes ? f.etapes : []);
    imageEnCours = f ? f.image || null : null;
    majApercu();
    $("#fenetre-formulaire").showModal();
    $("#fenetre-formulaire").scrollTop = 0;
    form.elements.nom.focus();
  }

  // Réduit l'image pour ne pas surcharger le navigateur
  function lireImage(fichier) {
    return new Promise((ok, ko) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        const max = 1200;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Image illisible")); };
      img.src = url;
    });
  }

  form.elements.image.addEventListener("change", async () => {
    const fichier = form.elements.image.files[0];
    if (!fichier) return;
    try {
      imageEnCours = await lireImage(fichier);
      majApercu();
    } catch (e) {
      alert("Impossible de lire cette image.");
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const nom = form.elements.nom.value.trim();
    if (!nom) { form.elements.nom.focus(); return; }
    const existante = fiches.find(f => f.id === form.dataset.id);
    const fiche = {
      id: form.dataset.id || nouvelId(),
      flamme: C.id,
      voie: form.elements.voie.value,
      nom,
      difficulte: form.elements.difficulte.value,
      duree: form.elements.duree.value.trim(),
      prerequis: form.elements.prerequis.value.trim(),
      description: form.elements.description ? form.elements.description.value.trim() : (existante && existante.description) || "",
      pratique: form.elements.pratique ? form.elements.pratique.value.trim() : (existante && existante.pratique) || "",
      ...(editeurEtapes ? { etapes: editeurEtapes.lire() } : {}),
      image: imageEnCours,
      cree: existante ? existante.cree : new Date().toISOString(),
      modifie: new Date().toISOString(),
    };
    try {
      await enregistrerFiche(fiche);
    } catch (err) {
      alert("La fiche n'a pas pu être enregistrée (" + err.message + ").");
      return;
    }
    fiches = fiches.filter(f => f.id !== fiche.id).concat(fiche);
    voieActive = fiche.voie;
    $("#fenetre-formulaire").close();
    afficherTout();
  });

  $("#annuler-formulaire").addEventListener("click", () => $("#fenetre-formulaire").close());
  $("#nouvelle").addEventListener("click", () => ouvrirFormulaire());
  $("#recherche").addEventListener("input", afficherGrille);
  $("#filtre-difficulte").addEventListener("change", afficherGrille);

  /* ---------- Sauvegarde / restauration ---------- */
  $("#exporter").addEventListener("click", () => {
    const donnees = JSON.stringify({ sylvergie: 1, flamme: C.id, fiches }, null, 1);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([donnees], { type: "application/json" }));
    a.download = `sylvergie-${C.id}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  $("#importer").addEventListener("click", () => $("#fichier-import").click());
  $("#fichier-import").addEventListener("change", async e => {
    const fichier = e.target.files[0];
    e.target.value = "";
    if (!fichier) return;
    try {
      const data = JSON.parse(await fichier.text());
      const liste = (Array.isArray(data) ? data : data.fiches || [])
        .filter(f => f && f.nom && f.voie)
        .map(f => ({ ...f, id: f.id || nouvelId(), flamme: C.id }));
      if (!liste.length) { alert("Aucune fiche trouvée dans ce fichier."); return; }
      if (!confirm(`Importer ${liste.length} fiche(s) ? Les fiches déjà présentes avec le même identifiant seront remplacées.`)) return;
      for (const f of liste) await enregistrerFiche(f);
      fiches = await chargerFiches();
      afficherTout();
    } catch (err) {
      alert("Ce fichier n'est pas une sauvegarde Sylvergie valide.");
    }
  });

  /* ---------- Démarrage ---------- */
  chargerFiches()
    .then(liste => { fiches = liste; afficherTout(); })
    .catch(() => {
      afficherTout();
      alert("Le navigateur bloque l'enregistrement des fiches (navigation privée ?).");
    });
})();
