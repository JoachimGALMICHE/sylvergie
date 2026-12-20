/* Petits outils communs aux pages qui utilisent le dictionnaire des symboles — Sylvergie */
(function () {
  "use strict";
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };

  // Liste des symboles reconnus dans un texte, avec leurs mots-clés
  function blocSymboles(texte, vide) {
    const trouves = window.SYMBOLES.trouver(texte);
    const z = el("div", "symboles-trouves");
    if (!trouves.length) {
      z.append(el("p", "aucun-symbole", vide || "Aucun symbole connu reconnu. Tu peux l'ajouter à ton dictionnaire."));
      return z;
    }
    trouves.forEach(s => {
      const b = el("div", "symbole-trouve");
      b.append(el("span", "symbole-nom", s.nom), el("span", "symbole-cat", s.cat));
      const mots = el("div", "mots");
      mots.style.justifyContent = "flex-start";
      s.mots.forEach(m => mots.append(el("span", "mot", m)));
      b.append(mots);
      z.append(b);
    });
    return z;
  }

  // Formulaire « Mon dictionnaire »
  function gererPerso(form, champNom, champMots, liste, apresChangement) {
    function afficher() {
      liste.innerHTML = "";
      const perso = window.SYMBOLES.liste().filter(s => s.perso);
      if (!perso.length) { liste.append(el("li", "aucun", "Aucun symbole personnel pour l'instant.")); return; }
      perso.forEach(s => {
        const li = el("li");
        li.append(el("span", "symbole-nom", s.nom), el("span", "syn-mots", s.mots.join(" · ")));
        const x = el("button", "mini danger-mini", "✕");
        x.type = "button";
        x.title = "Retirer de mon dictionnaire";
        x.setAttribute("aria-label", "Retirer " + s.nom);
        x.addEventListener("click", () => { window.SYMBOLES.retirer(s.nom); afficher(); apresChangement && apresChangement(); });
        li.append(x);
        liste.append(li);
      });
    }
    form.addEventListener("submit", e => {
      e.preventDefault();
      const nom = champNom.value.trim();
      const mots = champMots.value.split(",").map(m => m.trim()).filter(Boolean);
      if (!nom || !mots.length) { (nom ? champMots : champNom).focus(); return; }
      window.SYMBOLES.ajouter(nom, mots);
      champNom.value = "";
      champMots.value = "";
      afficher();
      apresChangement && apresChangement();
    });
    afficher();
  }

  async function copier(texte, bouton) {
    try { await navigator.clipboard.writeText(texte); }
    catch (_) {
      const t = el("textarea");
      t.value = texte;
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    if (bouton) {
      const avant = bouton.textContent;
      bouton.textContent = "Copié ✓";
      setTimeout(() => { bouton.textContent = avant; }, 1500);
    }
  }

  window.OUTILS = { el, blocSymboles, gererPerso, copier };
})();
