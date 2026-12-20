/* Moteur des aides au tirage — Sylvergie
   La page définit window.DIVINATION = {
     id, titre, sousTitre, couleur,
     inversion: true|false, libelleInverse: "Inversée",
     symboles: [{ id, nom, groupe, glyphe | traits, mots: [...], motsInv: [...], inversable }],
     tirages: [{ id, nom, colonnes, positions: [{ nom, sens, col, ligne }] }]
   }
   Le tirage en cours est gardé dans le navigateur (localStorage). */
(function () {
  "use strict";
  const D = window.DIVINATION;
  if (D.couleur) document.documentElement.style.setProperty("--flamme", D.couleur);
  document.title = "Sylvergie — " + D.titre;
  const LIB_INV = D.libelleInverse || "Inversée";
  const LIB_COURT = D.libelleCourt || LIB_INV.toLowerCase();

  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const NS = "http://www.w3.org/2000/svg";
  const symbole = id => D.symboles.find(s => s.id === id);
  const peutInverser = s => D.inversion && s && s.inversable !== false;

  /* ---------- État ---------- */
  const CLE = "sylvergie_tirage_" + D.id;
  let etat = null;
  try { etat = JSON.parse(localStorage.getItem(CLE)); } catch (_) {}
  if (!etat || !D.tirages.some(t => t.id === etat.tirage)) etat = { tirage: D.tirages[0].id, cartes: [], question: "", notes: "" };
  const memoriser = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (_) {} };
  const tirage = () => D.tirages.find(t => t.id === etat.tirage);
  // Palette de symboles dessinés (runes) : pour choisir par la forme, sans connaître le nom
  const AVEC_PALETTE = D.symboles.some(s => s.traits);
  const palettesOuvertes = new Set();

  /* ---------- En-tête ---------- */
  $("#titre").textContent = D.titre;
  $("#sous-titre").textContent = D.sousTitre || "";
  $("#question").value = etat.question || "";
  $("#notes").value = etat.notes || "";
  $("#question").addEventListener("input", e => { etat.question = e.target.value; memoriser(); afficherSynthese(); });
  $("#notes").addEventListener("input", e => { etat.notes = e.target.value; memoriser(); });
  if (!D.inversion) $("#zone-inversees").hidden = true;

  /* ---------- Glyphe ---------- */
  function glyphe(s, inverse) {
    const g = el("div", "glyphe" + (inverse ? " inverse" : ""));
    if (s.traits) {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "-1.5 -1.5 13 19");
      svg.setAttribute("aria-hidden", "true");
      if (!s.traits.length) {
        const c = document.createElementNS(NS, "rect");
        c.setAttribute("x", "1"); c.setAttribute("y", "1"); c.setAttribute("width", "8"); c.setAttribute("height", "14");
        c.setAttribute("rx", "2"); c.setAttribute("class", "vide");
        svg.append(c);
      }
      s.traits.forEach(([x1, y1, x2, y2]) => {
        const l = document.createElementNS(NS, "line");
        l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        svg.append(l);
      });
      g.append(svg);
    } else {
      g.append(el("span", "glyphe-texte", s.glyphe || "✦"));
      if (s.glyphe2) g.append(el("span", "glyphe-sous", s.glyphe2));
    }
    return g;
  }

  /* ---------- Choix du tirage ---------- */
  function afficherChoix() {
    const zone = $("#choix-tirage");
    zone.innerHTML = "";
    D.tirages.forEach(t => {
      const b = el("button", "voie" + (t.id === etat.tirage ? " active" : ""));
      b.type = "button";
      b.append(el("span", null, t.nom), el("span", "compte", t.positions.length));
      b.addEventListener("click", () => {
        if (t.id === etat.tirage) return;
        const rempli = etat.cartes.some(c => c && c.id);
        if (rempli && !confirm("Changer de tirage ? Les symboles déjà choisis seront gardés dans l'ordre, dans la limite des nouvelles positions.")) return;
        etat.tirage = t.id;
        etat.cartes = etat.cartes.slice(0, t.positions.length);
        memoriser();
        tout();
      });
      zone.append(b);
    });
  }

  /* ---------- Plateau ---------- */
  function afficherPlateau() {
    const t = tirage();
    const plateau = $("#plateau");
    plateau.innerHTML = "";
    plateau.style.setProperty("--colonnes", t.colonnes || t.positions.length);
    const utilises = new Set(etat.cartes.filter(c => c && c.id).map(c => c.id));

    t.positions.forEach((pos, i) => {
      const choix = etat.cartes[i] || null;
      const s = choix && symbole(choix.id);
      const inverse = !!(s && choix.inv && peutInverser(s));

      const case_ = el("div", "emplacement" + (s ? " rempli" : ""));
      if (pos.col) case_.style.gridColumn = pos.col;
      if (pos.ligne) case_.style.gridRow = pos.ligne;

      const entete = el("div", "pos-entete");
      entete.append(el("span", "pos-num", String(i + 1)), el("span", "pos-nom", pos.nom));
      case_.append(entete);
      if (pos.sens) case_.append(el("p", "pos-sens", pos.sens));

      // Sélecteur
      const select = el("select", "choix-symbole");
      select.setAttribute("aria-label", `Position ${i + 1} : ${pos.nom}`);
      select.append(new Option("— Choisir —", ""));
      const groupes = [...new Set(D.symboles.map(x => x.groupe || ""))];
      groupes.forEach(gp => {
        const parent = gp ? el("optgroup") : select;
        if (gp) parent.label = gp;
        D.symboles.filter(x => (x.groupe || "") === gp).forEach(x => {
          const o = new Option(x.nom, x.id);
          if (utilises.has(x.id) && (!choix || choix.id !== x.id)) { o.disabled = true; o.textContent += " (déjà tiré)"; }
          parent.append(o);
        });
        if (gp) select.append(parent);
      });
      select.value = s ? s.id : "";
      select.addEventListener("change", () => {
        etat.cartes[i] = select.value ? { id: select.value, inv: false } : null;
        memoriser();
        afficherPlateau();
        afficherSynthese();
      });
      case_.append(select);

      if (AVEC_PALETTE) {
        const ouverte = !s || palettesOuvertes.has(i);
        if (ouverte) {
          const pal = el("div", "palette");
          pal.setAttribute("role", "group");
          pal.setAttribute("aria-label", "Choisir par la forme");
          D.symboles.forEach(x => {
            const pris = utilises.has(x.id) && (!choix || choix.id !== x.id);
            const b = el("button", "palette-choix" + (s && s.id === x.id ? " actif" : ""));
            b.type = "button";
            b.title = x.nom;
            b.setAttribute("aria-label", x.nom + (pris ? " (déjà tirée)" : ""));
            b.disabled = pris;
            b.append(glyphe(x, false), el("span", "palette-nom", x.nom.replace(/ \(.*\)$/, "")));
            b.addEventListener("click", () => {
              etat.cartes[i] = { id: x.id, inv: false };
              palettesOuvertes.delete(i);
              memoriser();
              afficherPlateau();
              afficherSynthese();
            });
            pal.append(b);
          });
          case_.append(pal);
        } else {
          const changer = el("button", "lien-palette", "Changer de rune");
          changer.type = "button";
          changer.addEventListener("click", () => { palettesOuvertes.add(i); afficherPlateau(); });
          case_.append(changer);
        }
      }

      if (s) {
        if (peutInverser(s)) {
          const lab = el("label", "case-inverse");
          const cb = el("input");
          cb.type = "checkbox";
          cb.checked = inverse;
          cb.addEventListener("change", () => {
            etat.cartes[i].inv = cb.checked;
            memoriser();
            afficherPlateau();
            afficherSynthese();
          });
          lab.append(cb, document.createTextNode(" " + LIB_INV));
          case_.append(lab);
        } else if (D.inversion) {
          case_.append(el("p", "note-inverse", "Ne s'inverse pas"));
        }

        const res = el("div", "resultat");
        res.append(glyphe(s, inverse));
        const nom = el("h3", "res-nom", s.nom);
        res.append(nom);
        const sous = [];
        if (s.groupe) sous.push(s.groupe);
        if (inverse) sous.push(LIB_COURT);
        if (sous.length) res.append(el("p", "res-groupe", sous.join(" · ")));
        const mots = el("div", "mots");
        (inverse ? s.motsInv || s.mots : s.mots).forEach(m => mots.append(el("span", "mot" + (inverse ? " inv" : ""), m)));
        res.append(mots);
        case_.append(res);
      }
      plateau.append(case_);
    });
  }

  /* ---------- Synthèse ---------- */
  function texteTirage() {
    const t = tirage();
    const lignes = [`${D.titre} — ${t.nom}`];
    if (etat.question) lignes.push(`Question : ${etat.question}`);
    lignes.push("");
    t.positions.forEach((pos, i) => {
      const c = etat.cartes[i];
      const s = c && symbole(c.id);
      if (!s) { lignes.push(`${i + 1}. ${pos.nom} : —`); return; }
      const inv = c.inv && peutInverser(s);
      lignes.push(`${i + 1}. ${pos.nom} : ${s.nom}${inv ? " (" + LIB_COURT + ")" : ""} → ${(inv ? s.motsInv || s.mots : s.mots).join(", ")}`);
    });
    if (etat.notes) lignes.push("", "Notes :", etat.notes);
    return lignes.join("\n");
  }

  function afficherSynthese() {
    const t = tirage();
    const ol = $("#synthese");
    ol.innerHTML = "";
    let n = 0;
    t.positions.forEach((pos, i) => {
      const c = etat.cartes[i];
      const s = c && symbole(c.id);
      const li = el("li");
      li.append(el("span", "syn-pos", pos.nom));
      if (s) {
        n++;
        const inv = c.inv && peutInverser(s);
        li.append(el("span", "syn-nom", s.nom + (inv ? " (" + LIB_COURT + ")" : "")));
        li.append(el("span", "syn-mots", (inv ? s.motsInv || s.mots : s.mots).join(" · ")));
      } else {
        li.className = "vide";
        li.append(el("span", "syn-nom", "—"));
      }
      ol.append(li);
    });
    $("#etat-synthese").textContent = `${n} / ${t.positions.length} position(s) remplie(s)`;
  }

  /* ---------- Actions ---------- */
  $("#hasard").addEventListener("click", () => {
    const t = tirage();
    if (etat.cartes.some(c => c && c.id) && !confirm("Remplacer le tirage actuel par un tirage au hasard ?")) return;
    const paquet = D.symboles.slice();
    for (let i = paquet.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [paquet[i], paquet[j]] = [paquet[j], paquet[i]];
    }
    const avecInv = D.inversion && $("#avec-inversees").checked;
    etat.cartes = t.positions.map((_, i) => ({
      id: paquet[i].id,
      inv: avecInv && peutInverser(paquet[i]) && Math.random() < 0.5,
    }));
    memoriser();
    tout();
  });

  $("#effacer").addEventListener("click", () => {
    if (!confirm("Effacer le tirage, la question et les notes ?")) return;
    etat.cartes = [];
    etat.question = "";
    etat.notes = "";
    $("#question").value = "";
    $("#notes").value = "";
    memoriser();
    tout();
  });

  $("#copier").addEventListener("click", async () => {
    const texte = texteTirage();
    try {
      await navigator.clipboard.writeText(texte);
    } catch (_) {
      const t = el("textarea");
      t.value = texte;
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    const b = $("#copier");
    const avant = b.textContent;
    b.textContent = "Copié ✓";
    setTimeout(() => { b.textContent = avant; }, 1500);
  });

  function tout() {
    afficherChoix();
    afficherPlateau();
    afficherSynthese();
  }
  tout();
})();
