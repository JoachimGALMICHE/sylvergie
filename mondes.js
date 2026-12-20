/* Moteur des mondes (cartes + points d'intérêt) — Sylvergie
   La page définit window.FLAMME = { id, titre, sousTitre, couleur }
   Un monde : { id, flamme, type: "monde", nom, description, image, points: [{ id, x, y, nom, description, lien }] }
   x et y sont en % de la carte ; lien = id d'un autre monde (ou null). */
(function () {
  "use strict";
  const C = window.FLAMME;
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
  const enregistrer = liste => requete("readwrite", s => { liste.forEach(m => s.put(m)); });
  const supprimer = id => requete("readwrite", s => { s.delete(id); });

  /* ---------- État ---------- */
  let mondes = [];
  let actif = null;
  let mode = null;   // null | "placer" | { deplacer: idPoint }
  let zoom = 1;
  let pointOuvert = null;

  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const maintenant = () => new Date().toISOString();
  const monde = id => mondes.find(m => m.id === id);

  const ICONE =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="reflet" cx="36%" cy="32%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="currentColor"/><circle cx="50" cy="50" r="40" fill="url(#reflet)"/></svg>';
  $("#titre").textContent = C.titre;
  $("#sous-titre").textContent = C.sousTitre || "";
  $("#icone").innerHTML = ICONE;
  $("#icone svg").style.color = "var(--flamme)";

  /* ---------- Navigation ---------- */
  function route() {
    const m = location.hash.match(/^#monde=(.+)$/);
    actif = m ? monde(decodeURIComponent(m[1])) || null : null;
    mode = null;
    zoom = 1;
    afficher();
    window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", route);
  const allerA = id => { location.hash = "monde=" + encodeURIComponent(id); };
  const retourListe = () => { history.pushState(null, "", location.pathname); route(); };

  function afficher() {
    $("#vue-liste").hidden = !!actif;
    $("#vue-monde").hidden = !actif;
    if (actif) afficherMonde(); else afficherListe();
  }

  /* ---------- Liste des mondes ---------- */
  function afficherListe() {
    const grille = $("#grille-mondes");
    grille.innerHTML = "";
    const q = $("#recherche").value.trim().toLowerCase();
    const liste = mondes
      .filter(m => !q || m.nom.toLowerCase().includes(q) || (m.description || "").toLowerCase().includes(q))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    if (!liste.length) {
      const msg = el("div", "message-vide");
      msg.append(el("p", null, mondes.length ? "Aucun monde ne correspond à ta recherche." : "Aucun monde pour l'instant."));
      if (!mondes.length) {
        const b = el("button", "btn principal", "Créer le premier monde");
        b.type = "button";
        b.addEventListener("click", () => ouvrirFormMonde());
        msg.append(b);
      }
      grille.append(msg);
      return;
    }
    liste.forEach(m => {
      const c = el("button", "carte");
      c.type = "button";
      const v = el("div", "visuel");
      if (m.image) {
        const img = el("img");
        img.src = m.image;
        img.alt = "";
        img.loading = "lazy";
        v.append(img);
      } else {
        const vide = el("div", "vide-visuel");
        vide.innerHTML = ICONE;
        vide.style.color = "var(--flamme)";
        v.append(vide);
      }
      const corps = el("div", "corps");
      const meta = el("div", "meta");
      const n = (m.points || []).length;
      meta.append(el("span", "badge", `${n} point${n > 1 ? "s" : ""} d'intérêt`));
      corps.append(el("h3", null, m.nom), meta);
      c.append(v, corps);
      c.addEventListener("click", () => allerA(m.id));
      grille.append(c);
    });
  }
  $("#recherche").addEventListener("input", afficherListe);
  $("#nouveau-monde").addEventListener("click", () => ouvrirFormMonde());

  /* ---------- Vue d'un monde ---------- */
  function afficherMonde() {
    const m = actif;
    $("#nom-monde").textContent = m.nom;
    const desc = $("#description-monde");
    desc.textContent = m.description || "";
    desc.hidden = !m.description;

    // Mondes qui mènent ici
    const entrants = mondes.filter(x => x.id !== m.id && (x.points || []).some(p => p.lien === m.id));
    const zoneE = $("#entrants");
    zoneE.innerHTML = "";
    if (entrants.length) {
      zoneE.append(el("span", "entrants-label", "Accessible depuis :"));
      entrants.forEach(x => {
        const b = el("button", "lien-monde", "← " + x.nom);
        b.type = "button";
        b.addEventListener("click", () => allerA(x.id));
        zoneE.append(b);
      });
    }

    afficherCarte();
    afficherListePoints();
    majMode();
  }

  function afficherCarte() {
    const m = actif;
    const zone = $("#carte-zone");
    zone.innerHTML = "";
    $("#outils-carte").hidden = !m.image;
    if (!m.image) {
      const vide = el("div", "carte-vide");
      vide.append(el("p", null, "Ce monde n'a pas encore de carte."));
      const b = el("button", "btn principal", "Importer une carte");
      b.type = "button";
      b.addEventListener("click", () => ouvrirFormMonde(m));
      vide.append(b);
      zone.append(vide);
      return;
    }
    const cadre = el("div", "carte-cadre");
    cadre.id = "carte-cadre";
    cadre.style.width = zoom * 100 + "%";
    const img = el("img");
    img.src = m.image;
    img.alt = "Carte de " + m.nom;
    img.draggable = false;
    cadre.append(img);

    (m.points || []).forEach(p => {
      const pin = el("button", "pin" + (p.lien ? " a-lien" : ""));
      pin.type = "button";
      pin.style.left = p.x + "%";
      pin.style.top = p.y + "%";
      pin.dataset.id = p.id;
      pin.setAttribute("aria-label", p.nom);
      pin.append(el("span", "pin-nom", p.nom));
      pin.addEventListener("click", e => {
        e.stopPropagation();
        if (mode) return;
        ouvrirPoint(p);
      });
      cadre.append(pin);
    });

    cadre.addEventListener("click", async e => {
      if (!mode) return;
      const r = img.getBoundingClientRect();
      const x = Math.round(((e.clientX - r.left) / r.width) * 10000) / 100;
      const y = Math.round(((e.clientY - r.top) / r.height) * 10000) / 100;
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      if (mode === "placer") {
        mode = null;
        majMode();
        ouvrirFormPoint(null, { x, y });
      } else if (mode.deplacer) {
        const p = actif.points.find(pt => pt.id === mode.deplacer);
        mode = null;
        if (p) { p.x = x; p.y = y; await sauverActif(); }
        afficherMonde();
      }
    });
    zone.append(cadre);
    $("#zoom-valeur").textContent = Math.round(zoom * 100) + " %";
  }

  function afficherListePoints() {
    const ul = $("#liste-points");
    ul.innerHTML = "";
    const pts = (actif.points || []).slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    $("#titre-points").textContent = pts.length ? `Points d'intérêt (${pts.length})` : "Points d'intérêt";
    if (!pts.length) {
      ul.append(el("li", "aucun", actif.image ? "Aucun point pour l'instant. Clique sur « + Point d'intérêt » puis sur la carte." : "Importe d'abord une carte."));
      return;
    }
    pts.forEach(p => {
      const li = el("li");
      const b = el("button", "point-ligne");
      b.type = "button";
      b.append(el("span", "puce-point" + (p.lien ? " a-lien" : "")));
      b.append(el("span", "point-nom", p.nom));
      const cible = p.lien && monde(p.lien);
      if (cible) b.append(el("span", "point-vers", "→ " + cible.nom));
      b.addEventListener("click", () => { surligner(p.id); ouvrirPoint(p); });
      b.addEventListener("mouseenter", () => surligner(p.id));
      b.addEventListener("mouseleave", () => surligner(null));
      li.append(b);
      ul.append(li);
    });
  }
  function surligner(id) {
    document.querySelectorAll(".pin").forEach(p => p.classList.toggle("surligne", p.dataset.id === id));
  }

  function majMode() {
    const cadre = $("#carte-cadre");
    const bandeau = $("#bandeau-mode");
    if (cadre) cadre.classList.toggle("placement", !!mode);
    $("#placer").classList.toggle("actif", mode === "placer");
    if (mode === "placer") {
      bandeau.textContent = "Clique sur la carte pour placer le point d'intérêt · Échap pour annuler";
      bandeau.hidden = false;
    } else if (mode && mode.deplacer) {
      bandeau.textContent = "Clique sur la carte pour la nouvelle position · Échap pour annuler";
      bandeau.hidden = false;
    } else bandeau.hidden = true;
  }
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && mode) { mode = null; majMode(); }
  });

  $("#placer").addEventListener("click", () => {
    if (!actif.image) { ouvrirFormMonde(actif); return; }
    mode = mode === "placer" ? null : "placer";
    majMode();
    if (mode) $("#carte-zone").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  function changerZoom(z) {
    const zone = $("#carte-zone");
    const cx = (zone.scrollLeft + zone.clientWidth / 2) / zone.scrollWidth;
    const cy = (zone.scrollTop + zone.clientHeight / 2) / zone.scrollHeight;
    zoom = Math.min(4, Math.max(1, z));
    const cadre = $("#carte-cadre");
    if (cadre) cadre.style.width = zoom * 100 + "%";
    $("#zoom-valeur").textContent = Math.round(zoom * 100) + " %";
    zone.scrollLeft = cx * zone.scrollWidth - zone.clientWidth / 2;
    zone.scrollTop = cy * zone.scrollHeight - zone.clientHeight / 2;
  }
  $("#zoom-plus").addEventListener("click", () => changerZoom(zoom + 0.5));
  $("#zoom-moins").addEventListener("click", () => changerZoom(zoom - 0.5));

  $("#retour-liste").addEventListener("click", retourListe);
  $("#modifier-monde").addEventListener("click", () => ouvrirFormMonde(actif));
  $("#supprimer-monde").addEventListener("click", async () => {
    const m = actif;
    if (!confirm(`Supprimer définitivement le monde « ${m.nom} » et sa carte ?`)) return;
    await supprimer(m.id);
    mondes = mondes.filter(x => x.id !== m.id);
    // Les points qui menaient vers ce monde n'ont plus de lien
    const touches = mondes.filter(x => (x.points || []).some(p => p.lien === m.id));
    touches.forEach(x => x.points.forEach(p => { if (p.lien === m.id) p.lien = null; }));
    if (touches.length) await enregistrer(touches);
    retourListe();
  });

  async function sauverActif() {
    actif.modifie = maintenant();
    await enregistrer([actif]);
  }

  /* ---------- Fiche d'un point ---------- */
  function ouvrirPoint(p) {
    pointOuvert = p;
    const zone = $("#contenu-point");
    zone.innerHTML = "";
    zone.append(el("span", "type-label", actif.nom), el("h2", null, p.nom));
    if (p.description) zone.append(el("p", "texte texte-fiche", p.description));
    const cible = p.lien && monde(p.lien);
    const aller = $("#aller-point");
    aller.hidden = !cible;
    if (cible) aller.textContent = "Aller vers : " + cible.nom + " →";
    $("#fenetre-point").showModal();
  }
  $("#fermer-point").addEventListener("click", () => $("#fenetre-point").close());
  $("#aller-point").addEventListener("click", () => {
    $("#fenetre-point").close();
    if (pointOuvert && pointOuvert.lien) allerA(pointOuvert.lien);
  });
  $("#modifier-point").addEventListener("click", () => {
    $("#fenetre-point").close();
    ouvrirFormPoint(pointOuvert);
  });
  $("#deplacer-point").addEventListener("click", () => {
    $("#fenetre-point").close();
    mode = { deplacer: pointOuvert.id };
    majMode();
  });
  $("#supprimer-point").addEventListener("click", async () => {
    if (!confirm(`Supprimer le point « ${pointOuvert.nom} » ?`)) return;
    actif.points = actif.points.filter(p => p.id !== pointOuvert.id);
    await sauverActif();
    $("#fenetre-point").close();
    afficherMonde();
  });

  /* ---------- Formulaire point ---------- */
  const formP = $("#form-point");
  let ciblePoint = null; // { point, position }
  function ouvrirFormPoint(p, position) {
    ciblePoint = { point: p, position };
    formP.reset();
    $("#titre-form-point").textContent = p ? "Modifier le point" : "Nouveau point d'intérêt";
    formP.elements.nom.value = p ? p.nom : "";
    formP.elements.description.value = p ? p.description || "" : "";
    const sel = formP.elements.lien;
    sel.innerHTML = "";
    sel.append(new Option("— Aucun —", ""));
    mondes.filter(m => m.id !== actif.id).sort((a, b) => a.nom.localeCompare(b.nom, "fr"))
      .forEach(m => sel.append(new Option(m.nom, m.id)));
    sel.value = p && p.lien && monde(p.lien) ? p.lien : "";
    $("#aide-lien").hidden = mondes.length > 1;
    $("#fenetre-form-point").showModal();
    formP.elements.nom.focus();
  }
  formP.addEventListener("submit", async e => {
    e.preventDefault();
    const nom = formP.elements.nom.value.trim();
    if (!nom) { formP.elements.nom.focus(); return; }
    const { point, position } = ciblePoint;
    const donnees = {
      nom,
      description: formP.elements.description.value.trim(),
      lien: formP.elements.lien.value || null,
    };
    actif.points = actif.points || [];
    if (point) Object.assign(point, donnees);
    else actif.points.push({ id: nouvelId(), x: position.x, y: position.y, ...donnees });
    try { await sauverActif(); } catch (err) { alert("Enregistrement impossible (" + err.message + ")."); return; }
    $("#fenetre-form-point").close();
    afficherMonde();
  });
  $("#annuler-point").addEventListener("click", () => $("#fenetre-form-point").close());

  /* ---------- Images ---------- */
  function lireImage(fichier) {
    return new Promise((ok, ko) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        const max = 3000; // les cartes gardent une bonne définition pour le zoom
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#0d1517";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("illisible")); };
      img.src = url;
    });
  }

  /* ---------- Formulaire monde ---------- */
  const formM = $("#form-monde");
  let imageM = null;
  function apercuM() {
    const a = $("#apercu-carte");
    a.innerHTML = "";
    if (!imageM) return;
    const img = el("img");
    img.src = imageM;
    img.alt = "Aperçu de la carte";
    const retirer = el("button", "btn danger", "Retirer la carte");
    retirer.type = "button";
    retirer.addEventListener("click", () => {
      if (actif && formM.dataset.id === actif.id && (actif.points || []).length &&
          !confirm("Les points d'intérêt resteront, mais sans carte ils ne seront plus visibles. Continuer ?")) return;
      imageM = null;
      formM.elements.carte.value = "";
      apercuM();
    });
    a.append(img, retirer);
  }
  formM.elements.carte.addEventListener("change", async () => {
    const f = formM.elements.carte.files[0];
    if (!f) return;
    $("#etat-carte").textContent = "Lecture de la carte…";
    try {
      imageM = await lireImage(f);
      $("#etat-carte").textContent = "";
      apercuM();
    } catch (_) {
      formM.elements.carte.value = "";
      $("#etat-carte").textContent = "Ce fichier n'est pas une image que le navigateur sait lire (JPG, PNG, WEBP, SVG, GIF…).";
    }
  });
  function ouvrirFormMonde(m) {
    formM.reset();
    formM.dataset.id = m ? m.id : "";
    $("#titre-form-monde").textContent = m ? "Modifier le monde" : "Nouveau monde";
    formM.elements.nom.value = m ? m.nom : "";
    formM.elements.description.value = m ? m.description || "" : "";
    imageM = m ? m.image || null : null;
    $("#etat-carte").textContent = "";
    apercuM();
    $("#fenetre-monde").showModal();
    formM.elements.nom.focus();
  }
  formM.addEventListener("submit", async e => {
    e.preventDefault();
    const nom = formM.elements.nom.value.trim();
    if (!nom) { formM.elements.nom.focus(); return; }
    const existant = monde(formM.dataset.id);
    const m = {
      ...(existant || {}),
      id: existant ? existant.id : nouvelId(),
      flamme: C.id,
      type: "monde",
      nom,
      description: formM.elements.description.value.trim(),
      image: imageM,
      points: existant ? existant.points || [] : [],
      cree: existant ? existant.cree : maintenant(),
      modifie: maintenant(),
    };
    try { await enregistrer([m]); } catch (err) { alert("Enregistrement impossible (" + err.message + ")."); return; }
    mondes = mondes.filter(x => x.id !== m.id).concat(m);
    $("#fenetre-monde").close();
    if (actif && actif.id === m.id) { actif = m; afficherMonde(); }
    else allerA(m.id);
  });
  $("#annuler-monde").addEventListener("click", () => $("#fenetre-monde").close());

  /* ---------- Sauvegarde / import (fichier) ---------- */
  $("#exporter").addEventListener("click", () => {
    const json = JSON.stringify({ sylvergie: 1, flamme: C.id, fiches: mondes }, null, 1);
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
        .filter(m => m && m.id && m.nom && m.type === "monde")
        .map(m => ({ ...m, flamme: C.id, points: m.points || [] }));
      if (!liste.length) { alert("Aucun monde dans ce fichier."); return; }
      if (!confirm(`Importer ${liste.length} monde(s) ? Les mondes identiques seront remplacés.`)) return;
      await enregistrer(liste);
      mondes = (await charger()).filter(m => m.type === "monde");
      route();
    } catch (_) {
      alert("Ce fichier n'est pas une sauvegarde Sylvergie valide.");
    }
  });

  /* ---------- Démarrage ---------- */
  charger()
    .then(l => { mondes = l.filter(m => m.type === "monde"); route(); })
    .catch(() => { route(); alert("Le navigateur bloque l'enregistrement (navigation privée ?)."); });
})();
