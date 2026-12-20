/* Moteur des sphères organisées par entité — Sylvergie
   Chaque page définit window.FLAMME = { id, titre, sousTitre, couleur, voies: [...] }
   Une entité possède une fiche pour chaque type (voie).
   Entités et fiches sont enregistrées dans le navigateur (IndexedDB),
   dans la même base que les autres sphères (donc envoyées sur GitHub avec le reste). */
(function () {
  "use strict";
  const C = window.FLAMME;
  const DIFFICULTES = { simple: "Simple", intermediaire: "Intermédiaire", difficile: "Difficile" };

  if (C.couleur) document.documentElement.style.setProperty("--flamme", C.couleur);
  document.title = "Sylvergie — " + C.titre;

  /* ---------- Base de données ---------- */
  const dbPromesse = new Promise((ok, ko) => {
    const r = indexedDB.open("sylvergie", 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("fiches")) {
        db.createObjectStore("fiches", { keyPath: "id" }).createIndex("flamme", "flamme");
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
  const charger = () => requete("readonly", s => s.index("flamme").getAll(C.id));
  const enregistrer = f => requete("readwrite", s => s.put(f));
  const supprimer = ids => requete("readwrite", s => { ids.forEach(id => s.delete(id)); });

  /* ---------- État ---------- */
  let donnees = [];
  let entiteActive = null;
  let ficheOuverte = null; // { entite, index, fiche }

  const entites = () => donnees.filter(d => d.type === "entite");
  const idFiche = (idEntite, i) => `${idEntite}__${i}`;
  const ficheDe = (idEntite, i) => donnees.find(d => d.id === idFiche(idEntite, i));
  const nbFiches = idEntite => C.voies.filter((_, i) => ficheDe(idEntite, i)).length;

  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const maintenant = () => new Date().toISOString();

  const ICONE =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="reflet" cx="36%" cy="32%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="currentColor"/><circle cx="50" cy="50" r="40" fill="url(#reflet)"/></svg>';

  /* ---------- En-tête de page ---------- */
  $("#titre").textContent = C.titre;
  $("#sous-titre").textContent = C.sousTitre || "";
  $("#icone").innerHTML = ICONE;
  $("#icone svg").style.color = "var(--flamme)";
  const zoneTypes = $("#types");
  C.voies.forEach(v => zoneTypes.append(el("span", "type-puce", v)));

  /* ---------- Éléments communs ---------- */
  function badgeDifficulte(d) { return el("span", "badge " + d, DIFFICULTES[d] || d); }
  function visuel(rec) {
    const v = el("div", "visuel");
    if (rec && rec.image) {
      const img = el("img");
      img.src = rec.image;
      img.alt = "";
      img.loading = "lazy";
      v.appendChild(img);
    } else {
      const vide = el("div", "vide-visuel");
      vide.innerHTML = ICONE;
      vide.style.color = "var(--flamme)";
      v.appendChild(vide);
    }
    return v;
  }

  /* ---------- Navigation ---------- */
  function route() {
    const m = location.hash.match(/^#entite=(.+)$/);
    entiteActive = m ? entites().find(e => e.id === decodeURIComponent(m[1])) || null : null;
    afficher();
  }
  window.addEventListener("hashchange", route);
  const ouvrirEntite = id => { location.hash = "entite=" + encodeURIComponent(id); };
  const retourListe = () => { history.pushState(null, "", location.pathname); route(); };

  function afficher() {
    $("#vue-liste").hidden = !!entiteActive;
    $("#vue-entite").hidden = !entiteActive;
    if (entiteActive) afficherEntite(); else afficherListe();
    window.scrollTo({ top: 0 });
  }

  /* ---------- Liste des entités ---------- */
  function afficherListe() {
    const grille = $("#grille-entites");
    grille.innerHTML = "";
    const recherche = $("#recherche").value.trim().toLowerCase();
    const liste = entites()
      .filter(e => !recherche || e.nom.toLowerCase().includes(recherche))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

    if (!liste.length) {
      const m = el("div", "message-vide");
      m.append(el("p", null, entites().length ? "Aucune entité ne correspond à ta recherche." : "Aucune entité pour l'instant."));
      if (!entites().length) {
        const b = el("button", "btn principal", "Créer la première entité");
        b.type = "button";
        b.addEventListener("click", () => ouvrirFormEntite());
        m.append(b);
      }
      grille.appendChild(m);
      return;
    }
    liste.forEach(e => {
      const c = el("button", "carte");
      c.type = "button";
      const corps = el("div", "corps");
      const n = nbFiches(e.id);
      const meta = el("div", "meta");
      meta.append(el("span", "badge" + (n === C.voies.length ? " complet" : ""), `${n} / ${C.voies.length} fiches`));
      corps.append(el("h3", null, e.nom), meta);
      c.append(visuel(e), corps);
      c.addEventListener("click", () => ouvrirEntite(e.id));
      grille.appendChild(c);
    });
  }
  $("#recherche").addEventListener("input", afficherListe);
  $("#nouvelle-entite").addEventListener("click", () => ouvrirFormEntite());

  /* ---------- Vue d'une entité ---------- */
  function afficherEntite() {
    const e = entiteActive;
    const entete = $("#entete-entite");
    entete.innerHTML = "";
    if (e.image) {
      const img = el("img", "portrait");
      img.src = e.image;
      img.alt = e.nom;
      entete.append(img);
    }
    const texte = el("div", "texte-entite");
    texte.append(el("h2", null, e.nom));
    if (e.description) texte.append(el("p", "texte", e.description));
    const n = nbFiches(e.id);
    texte.append(el("p", "progression", `${n} fiche(s) rédigée(s) sur ${C.voies.length}`));
    entete.append(texte);

    const grille = $("#grille-types");
    grille.innerHTML = "";
    C.voies.forEach((voie, i) => {
      const f = ficheDe(e.id, i);
      const c = el("button", "carte carte-texte" + (f ? "" : " a-creer"));
      c.type = "button";
      const corps = el("div", "corps");
      corps.append(el("span", "type-label", voie));
      if (f) {
        corps.append(el("h3", null, f.nom));
        const t = texteDe(f);
        if (t) corps.append(el("p", "extrait", t.length > 160 ? t.slice(0, 160).trim() + "…" : t));
        c.addEventListener("click", () => ouvrirFiche(e, i, f));
      } else {
        corps.append(el("h3", null, "+ Écrire cette fiche"));
        c.addEventListener("click", () => ouvrirFormFiche(e, i, null));
      }
      c.append(corps);
      grille.appendChild(c);
    });
  }
  // Texte d'une fiche (reprend les anciens champs si la fiche date d'avant)
  function texteDe(f) {
    if (f.texte != null) return f.texte;
    return [f.description, f.pratique].filter(Boolean).join("\n\n");
  }
  $("#retour-liste").addEventListener("click", retourListe);
  $("#modifier-entite").addEventListener("click", () => ouvrirFormEntite(entiteActive));
  $("#supprimer-entite").addEventListener("click", async () => {
    const e = entiteActive;
    const n = nbFiches(e.id);
    if (!confirm(`Supprimer définitivement l'entité « ${e.nom} »${n ? ` et ses ${n} fiche(s)` : ""} ?`)) return;
    const ids = [e.id, ...C.voies.map((_, i) => idFiche(e.id, i))];
    await supprimer(ids);
    donnees = donnees.filter(d => !ids.includes(d.id));
    retourListe();
  });

  /* ---------- Lecture d'une fiche ---------- */
  function section(titre, contenu) {
    const s = el("section");
    s.append(el("h4", null, titre), contenu);
    return s;
  }
  function ouvrirFiche(entite, index, f) {
    ficheOuverte = { entite, index, fiche: f };
    const zone = $("#contenu-fiche");
    zone.innerHTML = "";
    const meta = el("div", "meta");
    meta.append(el("span", "badge", entite.nom), el("span", "badge", C.voies[index]));
    zone.append(meta, el("h2", "titre-fiche", f.nom));
    const t = texteDe(f);
    if (t) zone.append(el("div", "texte texte-fiche", t));
    $("#fenetre-fiche").showModal();
    $("#fenetre-fiche").scrollTop = 0;
  }
  $("#fermer-fiche").addEventListener("click", () => $("#fenetre-fiche").close());
  $("#modifier-fiche").addEventListener("click", () => {
    $("#fenetre-fiche").close();
    ouvrirFormFiche(ficheOuverte.entite, ficheOuverte.index, ficheOuverte.fiche);
  });
  $("#vider-fiche").addEventListener("click", async () => {
    const { fiche } = ficheOuverte;
    if (!confirm(`Effacer le contenu de la fiche « ${fiche.nom} » ?`)) return;
    await supprimer([fiche.id]);
    donnees = donnees.filter(d => d.id !== fiche.id);
    $("#fenetre-fiche").close();
    afficher();
  });

  /* ---------- Images ---------- */
  function lireImage(fichier) {
    return new Promise((ok, ko) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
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
  // Gestion d'un champ image + aperçu
  function champImage(input, zoneApercu) {
    let valeur = null;
    function maj() {
      zoneApercu.innerHTML = "";
      if (!valeur) return;
      const img = el("img");
      img.src = valeur;
      img.alt = "Aperçu";
      const retirer = el("button", "btn danger", "Retirer l'image");
      retirer.type = "button";
      retirer.addEventListener("click", () => { valeur = null; input.value = ""; maj(); });
      zoneApercu.append(img, retirer);
    }
    input.addEventListener("change", async () => {
      const f = input.files[0];
      if (!f) return;
      try { valeur = await lireImage(f); maj(); } catch (_) { alert("Impossible de lire cette image."); }
    });
    return { get: () => valeur, set: v => { valeur = v || null; input.value = ""; maj(); } };
  }

  /* ---------- Formulaire entité ---------- */
  const formE = $("#form-entite");
  const imageE = champImage(formE.elements.image, $("#apercu-entite"));
  function ouvrirFormEntite(e) {
    formE.reset();
    formE.dataset.id = e ? e.id : "";
    $("#titre-form-entite").textContent = e ? "Modifier l'entité" : "Nouvelle entité";
    formE.elements.nom.value = e ? e.nom : "";
    formE.elements.description.value = e ? e.description || "" : "";
    imageE.set(e ? e.image : null);
    $("#fenetre-entite").showModal();
    formE.elements.nom.focus();
  }
  formE.addEventListener("submit", async ev => {
    ev.preventDefault();
    const nom = formE.elements.nom.value.trim();
    if (!nom) { formE.elements.nom.focus(); return; }
    const existante = donnees.find(d => d.id === formE.dataset.id);
    const e = {
      id: formE.dataset.id || nouvelId(),
      flamme: C.id,
      type: "entite",
      nom,
      description: formE.elements.description.value.trim(),
      image: imageE.get(),
      cree: existante ? existante.cree : maintenant(),
      modifie: maintenant(),
    };
    try { await enregistrer(e); } catch (err) { alert("Enregistrement impossible (" + err.message + ")."); return; }
    donnees = donnees.filter(d => d.id !== e.id).concat(e);
    $("#fenetre-entite").close();
    if (entiteActive && entiteActive.id === e.id) { entiteActive = e; afficher(); }
    else ouvrirEntite(e.id);
  });
  $("#annuler-entite").addEventListener("click", () => $("#fenetre-entite").close());

  /* ---------- Formulaire fiche ---------- */
  const formF = $("#form-fiche");
  let cibleFiche = null; // { entite, index }
  function ouvrirFormFiche(entite, index, f) {
    cibleFiche = { entite, index };
    formF.reset();
    $("#titre-form-fiche").textContent = (f ? "Modifier : " : "") + C.voies[index];
    $("#sous-titre-form-fiche").textContent = entite.nom;
    formF.elements.nom.value = f ? f.nom : `${C.voies[index]} — ${entite.nom}`;
    formF.elements.texte.value = f ? texteDe(f) : "";
    $("#fenetre-form-fiche").showModal();
    $("#fenetre-form-fiche").scrollTop = 0;
    formF.elements.nom.focus();
  }
  formF.addEventListener("submit", async ev => {
    ev.preventDefault();
    const nom = formF.elements.nom.value.trim();
    if (!nom) { formF.elements.nom.focus(); return; }
    const { entite, index } = cibleFiche;
    const id = idFiche(entite.id, index);
    const existante = donnees.find(d => d.id === id);
    const f = {
      id,
      flamme: C.id,
      entite: entite.id,
      voie: C.voies[index],
      nom,
      texte: formF.elements.texte.value.trim(),
      cree: existante ? existante.cree : maintenant(),
      modifie: maintenant(),
    };
    try { await enregistrer(f); } catch (err) { alert("Enregistrement impossible (" + err.message + ")."); return; }
    donnees = donnees.filter(d => d.id !== id).concat(f);
    $("#fenetre-form-fiche").close();
    afficher();
  });
  $("#annuler-fiche").addEventListener("click", () => $("#fenetre-form-fiche").close());

  /* ---------- Sauvegarde / import (fichier) ---------- */
  $("#exporter").addEventListener("click", () => {
    const json = JSON.stringify({ sylvergie: 1, flamme: C.id, fiches: donnees }, null, 1);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    a.download = `sylvergie-${C.id}-${maintenant().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#importer").addEventListener("click", () => $("#fichier-import").click());
  $("#fichier-import").addEventListener("change", async ev => {
    const fichier = ev.target.files[0];
    ev.target.value = "";
    if (!fichier) return;
    try {
      const data = JSON.parse(await fichier.text());
      const liste = (Array.isArray(data) ? data : data.fiches || [])
        .filter(d => d && d.id && d.nom && (d.type === "entite" || d.entite))
        .map(d => ({ ...d, flamme: C.id }));
      if (!liste.length) { alert("Rien à importer dans ce fichier pour cette sphère."); return; }
      const ne = liste.filter(d => d.type === "entite").length;
      if (!confirm(`Importer ${ne} entité(s) et ${liste.length - ne} fiche(s) ? Les éléments identiques seront remplacés.`)) return;
      for (const d of liste) await enregistrer(d);
      donnees = await charger();
      route();
    } catch (_) {
      alert("Ce fichier n'est pas une sauvegarde Sylvergie valide.");
    }
  });

  /* ---------- Démarrage ---------- */
  charger()
    .then(l => { donnees = l; route(); })
    .catch(() => { route(); alert("Le navigateur bloque l'enregistrement (navigation privée ?)."); });
})();
