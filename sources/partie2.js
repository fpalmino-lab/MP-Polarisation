// ################ PARTIE 2 : LOGIQUE DU TP POLARISATION ################
//
// CONVENTIONS
//  - la lumière se propage selon l'axe x du banc, du laser vers le détecteur ;
//  - les angles sont comptés depuis la verticale, positifs dans le sens inverse des
//    aiguilles d'une montre pour un observateur qui REÇOIT la lumière ;
//  - polarisation « droite » : pour cet observateur, le champ E tourne dans le sens
//    des aiguilles d'une montre ; « gauche » : dans l'autre sens ;
//  - composants idéaux : aucune perte, extinction parfaite, détecteur sans bruit.
//
// A REGLER ICI
var P_LASER = 2;          // puissance du laser en mW (1 mW après un polariseur si le laser est non polarisé)
var TOL_ANGLE = 3;        // tolérance du jeu sur l'angle, en degrés
var LAMBDA_VUE = 0.28;    // longueur d'onde dessinée, en mètres
var PERIODE_VUE = 2.6;    // période dessinée, en secondes

// ============ OPTIQUE : vecteurs de Stokes (énergie) et de Jones (champ dessiné) ============
// Un état = { S: [S0,S1,S2,S3], J: [Re E1, Im E1, Re E2, Im E2] } ; E1 selon y (vertical), E2 selon z.
// J ne décrit que la partie polarisée. S3 > 0 : gauche.
var POLA = (function () {
  var RAD = Math.PI / 180;
  function mod(a, n) { return ((a % n) + n) % n; }
  function ecart(a, b) { return Math.abs(mod(a - b + 90, 180) - 90); }        // entre deux axes
  function taux(e) { return e.S[0] < 1e-9 ? 0 : Math.min(1, Math.hypot(e.S[1], e.S[2], e.S[3]) / e.S[0]); }
  // I : puissance, p : taux de polarisation, psi : grand axe, chi : ellipticité (degrés, > 0 = gauche)
  function source(I, p, psi, chi) {
    var a = psi * RAD, c = (chi || 0) * RAD, r = Math.sqrt(I * p);
    return { S: [I, I * p * Math.cos(2 * c) * Math.cos(2 * a), I * p * Math.cos(2 * c) * Math.sin(2 * a), I * p * Math.sin(2 * c)],
      J: [r * Math.cos(a) * Math.cos(c), r * Math.sin(a) * Math.sin(c), r * Math.sin(a) * Math.cos(c), -r * Math.cos(a) * Math.sin(c)] };
  }
  function polariseur(e, angle) {
    var a = angle * RAD, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(2 * a), s2 = Math.sin(2 * a), J = e.J, re, im;
    var I = Math.max(0, (e.S[0] + c2 * e.S[1] + s2 * e.S[2]) / 2);
    if (taux(e) > 0.999) { re = c * J[0] + s * J[2]; im = c * J[1] + s * J[3]; } else { re = Math.sqrt(I); im = 0; }
    return { S: [I, I * c2, I * s2, 0], J: [c * re, c * im, s * re, s * im] };
  }
  // lame à retard : angle = axe rapide, retard = 180 (λ/2) ou 90 (λ/4)
  function lame(e, angle, retard) {
    var a = angle * RAD, g = retard * RAD, c2 = Math.cos(2 * a), s2 = Math.sin(2 * a), S = e.S, J = e.J;
    var u = c2 * S[1] + s2 * S[2], v = -s2 * S[1] + c2 * S[2], w = S[3], cg = Math.cos(g), sg = Math.sin(g);
    var v2 = cg * v - sg * w, w2 = sg * v + cg * w;                           // rotation autour de l'axe rapide
    var c = Math.cos(a), s = Math.sin(a), h = g / 2, ch = Math.cos(h), sh = Math.sin(h);
    var fr = c * J[0] + s * J[2], fi = c * J[1] + s * J[3], lr = -s * J[0] + c * J[2], li = -s * J[1] + c * J[3];
    var Fr = fr * ch - fi * sh, Fi = fr * sh + fi * ch, Lr = lr * ch + li * sh, Li = -lr * sh + li * ch;   // axe rapide en avance
    return { S: [S[0], c2 * u - s2 * v2, s2 * u + c2 * v2, w2],
      J: [c * Fr - s * Lr, c * Fi - s * Li, s * Fr + c * Lr, s * Fi + c * Li] };
  }
  // elements : [{ type: 'P' | 'L2' | 'L4', angle }] ; renvoie les états avant, entre et après
  function chaine(src, elements) {
    var l = [src];
    elements.forEach(function (x) {
      var e = l[l.length - 1];
      l.push(x.type === 'P' ? polariseur(e, x.angle) : lame(e, x.angle, x.type === 'L2' ? 180 : 90));
    });
    return l;
  }
  function decrire(e) {
    var p = taux(e), r = { I: e.S[0], p: p, psi: 0, chi: 0, type: 'eteint' };
    if (e.S[0] < 1e-6) return r;
    if (p < 0.01) { r.type = 'nat'; return r; }
    r.chi = Math.asin(Math.max(-1, Math.min(1, e.S[3] / (e.S[0] * p)))) / 2 / RAD;
    r.psi = mod(Math.atan2(e.S[2], e.S[1]) / 2 / RAD, 180); if (r.psi > 179.95) r.psi = 0;
    r.type = p < 0.99 ? 'part' : Math.abs(r.chi) < 0.5 ? 'rect' : Math.abs(r.chi) > 44.5 ? 'circ' : 'ell';
    return r;
  }
  return { mod: mod, ecart: ecart, source: source, chaine: chaine, decrire: decrire, taux: taux };
})();

// ============ OUTILS DE DESSIN ============
var POLICE = 'Roboto, "Segoe UI", Arial, sans-serif';
var ENCRE = '#eef3f8', ENCRE2 = '#a9b8c8', FOND = '#102030', VERT = '#5fe08a', JAUNE = '#ffe14a', ROUGE = '#ff9a8a', BLEU = '#338ced';
function virgule(x, n) { return x.toFixed(n).replace('.', ','); }

// Ecran dessiné par le script ; redessiné seulement quand son contenu change
AFRAME.registerComponent('toile-vr', {
  schema: { l: { default: 1 }, h: { default: 0.5 }, res: { default: 600 } },
  init: function () {
    var d = this.data, cv = this.cv = document.createElement('canvas');
    cv.width = Math.round(d.l * d.res); cv.height = Math.round(d.h * d.res);
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.el.setObject3D('toile', new THREE.Mesh(new THREE.PlaneGeometry(d.l, d.h), new THREE.MeshBasicMaterial({ map: this.tex })));
  },
  dessiner: function (f) {
    var c = this.cv.getContext('2d'), w = this.cv.width, h = this.cv.height;
    c.setLineDash([]); c.globalAlpha = 1; c.fillStyle = FOND; c.fillRect(0, 0, w, h);
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    f(c, w, h); this.tex.needsUpdate = true;
  }
});
function police(c, px, gras) { c.font = (gras ? '700 ' : '500 ') + px + 'px ' + POLICE; }
// texte avec retour à la ligne ; renvoie l'ordonnée de la ligne suivante
function paragraphe(c, txt, x, y, large, inter) {
  String(txt).split('\n').forEach(function (para) {
    var li = '';
    para.split(' ').forEach(function (mot) {
      var t = li ? li + ' ' + mot : mot;
      if (li && c.measureText(t).width > large) { c.fillText(li, x, y); y += inter; li = mot; } else li = t;
    });
    c.fillText(li, x, y); y += inter;
  });
  return y;
}

// Couronne graduée fixe : un trait tous les 10°, un long tous les 30°
AFRAME.registerComponent('graduation', {
  init: function () {
    var p = [], i, a, r;
    for (i = 0; i < 36; i++) { a = i * Math.PI / 18; r = i % 3 ? 0.185 : 0.2; p.push(0, 0.172 * Math.cos(a), 0.172 * Math.sin(a), 0, r * Math.cos(a), r * Math.sin(a)); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    var m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dfe8f0' }));
    m.raycast = function () {};                    // ne doit pas arrêter le laser des manettes
    this.el.setObject3D('graduation', m);
  }
});

// ============ CHAMP ELECTRIQUE ANIME ============
// Des vecteurs partent de l'axe du faisceau, une courbe relie leurs pointes.
AFRAME.registerComponent('champ-e', {
  init: function () {
    var N = this.N = 104, g1 = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), g2;
    g1.translate(0, 0.5, 0); g2 = g1.clone();
    this.vec = new THREE.InstancedMesh(g1, new THREE.MeshBasicMaterial({ color: '#3fae5c' }), N);
    this.cou = new THREE.InstancedMesh(g2, new THREE.MeshBasicMaterial({ color: JAUNE }), N);
    this.vec.frustumCulled = this.cou.frustumCulled = false;
    this.el.setObject3D('vecteurs', this.vec); this.el.setObject3D('courbe', this.cou);
    this.segments = []; this.t = 0; this.y = new Float32Array(N); this.z = new Float32Array(N); this.s = new Int8Array(N);
    this.m = new THREE.Matrix4(); this.nul = new THREE.Matrix4().makeScale(0, 0, 0);
    this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.e = new THREE.Vector3(); this.Y = new THREE.Vector3(0, 1, 0);
  },
  // segments : [{ x1, x2, etat, cache }]
  regler: function (segments) { this.segments = segments; },
  tick: function (t, dt) {
    if (!this.el.object3D.visible) return;
    this.t += Math.min(dt || 16, 100) / 1000;
    var N = this.N, x0 = -0.99, pas = 0.02, amp = 0.115 / Math.sqrt(P_LASER), i, j, x, sg, k = 0, f, w, p, a, r, c, s, L, d;
    for (i = 0; i < N; i++) {
      x = x0 + i * pas; this.s[i] = -1; this.vec.setMatrixAt(i, this.nul); this.cou.setMatrixAt(i, this.nul);
      while (k < this.segments.length && x > this.segments[k].x2 - 0.008) k++;
      sg = this.segments[k];
      if (!sg || sg.cache || x < sg.x1 + 0.008) continue;
      f = 2 * Math.PI * (this.t / PERIODE_VUE - x / LAMBDA_VUE); c = Math.cos(f); s = Math.sin(f);
      var J = sg.etat.J, y = J[0] * c - J[1] * s, z = J[2] * c - J[3] * s;
      p = POLA.taux(sg.etat);
      if (p < 0.99) {                              // partie non polarisée : direction et phase changent au hasard
        r = Math.sqrt(sg.etat.S[0] * (1 - p));
        a = 0.31 * f + 2.3 * Math.sin(0.43 * f) + 1.7 * Math.sin(0.27 * f + 2);
        w = r * Math.cos(f + 1.9 * Math.sin(0.37 * f) + 1.3 * Math.sin(0.61 * f + 1));
        y += w * Math.cos(a); z += w * Math.sin(a);
      }
      y *= amp; z *= amp; this.y[i] = y; this.z[i] = z; this.s[i] = k;
      L = Math.sqrt(y * y + z * z);
      if (L > 0.0015) {
        d = 0.0016; var uy = y / L, uz = z / L;
        this.m.set(d, 0, 0, x, 0, y, -uz * d, 0, 0, z, uy * d, 0, 0, 0, 0, 1);
        this.vec.setMatrixAt(i, this.m);
      }
      j = i - 1;
      if (j >= 0 && this.s[j] === k && sg.etat.S[0] > 1e-5) {
        this.a.set(x - pas, this.y[j], this.z[j]); this.b.set(pas, y - this.y[j], z - this.z[j]); L = this.b.length();
        this.q.setFromUnitVectors(this.Y, this.b.divideScalar(L));
        this.m.compose(this.a, this.q, this.e.set(0.0035, L, 0.0035)); this.cou.setMatrixAt(i, this.m);
      }
    }
    this.vec.instanceMatrix.needsUpdate = true; this.cou.instanceMatrix.needsUpdate = true;
  }
});

// ============ LES ETAPES : textes, éléments sur le banc, conditions de validation ============
// ok(tp) devient vrai quand la consigne est faite ; les consignes se valident dans l'ordre.
var NOMS = { nat: 'non polarisée', part: 'partiellement polarisée', rect: 'rectiligne', circ: 'circulaire', ell: 'elliptique', eteint: 'extinction' };
var ETAPES = [
  { bouton: '1. Test du laser', titre: '1. Le laser est-il polarisé ?', elements: ['P'], angles: { P: 0 }, ymax: 2,
    axeX: 'Angle du polariseur (°)',
    intro: 'Le laser est tiré au sort : non polarisé ou partiellement polarisé. Un seul polariseur permet de le savoir.',
    consignes: [
      { t: 'Tourner le polariseur sur 180° en regardant le détecteur.', ok: function (tp) { return tp.explore() >= 17; } },
      { t: 'Relever au moins 7 points répartis entre 0° et 180°.', ok: function (tp) { return tp.nbPoints() >= 7 && tp.trou() <= 45; } },
      { t: 'Calculer T = (Imax − Imin) / (Imax + Imin), puis répondre à la question.', quiz: true }
    ],
    question: 'D’après les mesures, le laser est :', reponses: ['Non polarisé', 'Partiellement polarisé'] },
  { bouton: '2. Loi de Malus', titre: '2. Loi de Malus', elements: ['P', 'A'], angles: { P: 0, A: 30 }, ymax: 1,
    axeX: 'θ = angle analyseur − angle polariseur (°)',
    intro: 'Laser non polarisé. Le polariseur reste fixe, on tourne l’analyseur. θ est l’angle entre leurs deux axes.',
    consignes: [
      { t: 'Chercher le maximum d’intensité (θ = 0°) et relever ce point : c’est I₀.', ok: function (tp) { return tp.points.some(function (p) { return p.x === 0; }); } },
      { t: 'Chercher l’extinction : les deux axes sont alors croisés.', ok: function (tp) { return tp.I < 1e-4; } },
      { t: 'Relever au moins 8 points entre 0° et 180°.', ok: function (tp) { return tp.nbPoints() >= 8; } },
      { t: 'Afficher la courbe théorique I₀ cos²θ et comparer aux mesures.', ok: function (tp) { return tp.courbe; } },
      { t: 'Répondre à la question.', quiz: true }
    ],
    question: 'Pour θ = 60°, l’intensité transmise vaut :', reponses: ['I₀ / 2', 'I₀ / 4', '3 I₀ / 4'], bonne: 1,
    juste: 'cos²(60°) = 0,25 : il reste un quart de I₀.', faux: 'La loi de Malus contient le carré du cosinus. Vérifier en réglant θ = 60°.' },
  { id: 'LN', bouton: '3. Lignes neutres', titre: '3. Lignes neutres des lames', elements: ['P', 'A'], angles: { P: 0, A: 30, L2: 0, L4: 0 }, ymax: 1,
    axeX: 'Angle lu sur la monture de la lame (°)',
    intro: 'Une lame a deux lignes neutres : une lumière polarisée suivant l’une d’elles la traverse sans changer. Ici leur direction est inconnue.',
    consignes: [
      { t: 'Sans lame, croiser polariseur et analyseur : I = 0. Ne plus y toucher.', ok: function (tp) { return !tp.lameActive() && tp.I < 1e-4; } },
      { t: 'Prendre la lame λ/2 sur l’étagère et la poser dans l’anneau jaune : la lumière revient.', ok: function (tp) { return tp.lameActive() === 'L2' && tp.croises() && tp.I > 1e-4; } },
      { t: 'Tourner la lame seule : trouver et relever ses deux extinctions.', ok: function (tp) { return tp.neutres('L2') >= 2; } },
      { t: 'Poser la lame λ/4 à la place et relever aussi ses deux extinctions.', ok: function (tp) { return tp.neutres('L4') >= 2; } },
      { t: 'Répondre à la question.', quiz: true }
    ],
    question: 'Quel angle sépare les deux lignes neutres d’une lame ?', reponses: ['45°', '90°', '180°'], bonne: 1,
    juste: 'Elles sont perpendiculaires. L’une est l’axe rapide, l’autre l’axe lent. L’extinction ne dit pas laquelle : le fabricant marque l’axe rapide (trait à deux pointes, maintenant visible).',
    faux: 'Comparer les deux angles d’extinction relevés pour une même lame.' },
  { id: 'L2', bouton: '4. Lame λ/2', titre: '4. Lame demi-onde', elements: ['P', 'L2', 'A'], angles: { P: 0, L2: 0, A: 30 }, ymax: 180, xmax: 90,
    axeX: 'α = angle axe rapide − angle polariseur (°)', axeY: 'Rotation de l’analyseur (°)',
    intro: 'La lame λ/2 est entre le polariseur et l’analyseur. Son axe rapide, l’une des lignes neutres (trait à deux pointes), fait l’angle α avec le polariseur.',
    consignes: [
      { t: 'Laisser α = 0° et tourner l’analyseur jusqu’à l’extinction (90°).', ok: function (tp) { return tp.alpha() % 90 === 0 && tp.I < 1e-4; } },
      { t: 'Tourner la lame, par exemple α = 20° : la lumière revient.', ok: function (tp) { return tp.alpha() % 90 !== 0 && tp.I > 1e-4; } },
      { t: 'Tourner l’analyseur pour retrouver l’extinction, puis relever le point.', ok: function (tp) { return tp.nbLame() >= 1; } },
      { t: 'Recommencer pour avoir 3 angles α différents.', ok: function (tp) { return tp.nbLame() >= 3; } },
      { t: 'Répondre à la question.', quiz: true }
    ],
    question: 'Quand la lame λ/2 tourne de α, la polarisation tourne de :', reponses: ['α / 2', 'α', '2α'], bonne: 2,
    juste: 'La polarisation reste rectiligne et tourne de 2α : elle devient symétrique par rapport à l’axe rapide.', faux: 'Comparer, pour chaque point du graphe, la rotation de l’analyseur à α.' },
  { id: 'L4', bouton: '5. Lame λ/4', titre: '5. Lame quart d’onde', elements: ['P', 'L4', 'A'], angles: { P: 0, L4: 0, A: 30 }, ymax: 1,
    axeX: 'Angle analyseur − angle polariseur (°)',
    intro: 'La lame λ/4 remplace la lame λ/2. α est toujours l’angle entre son axe rapide et le polariseur.',
    consignes: [
      { t: 'Laisser α = 0° et chercher l’extinction : la polarisation n’a pas changé.', ok: function (tp) { return tp.alpha() % 90 === 0 && tp.I < 1e-4; } },
      { t: 'Régler α = 30° et relever 5 points en tournant l’analyseur : plus d’extinction.', ok: function (tp) { var a = tp.alpha() % 90; return a >= 5 && a <= 85 && Math.abs(a - 45) >= 5 && tp.nbPoints() >= 5; } },
      { t: 'Régler α = 45° et relever 5 points en tournant l’analyseur.', ok: function (tp) { return tp.alpha() % 90 === 45 && tp.nbPoints() >= 5; } },
      { t: 'Répondre à la question.', quiz: true }
    ],
    question: 'I ne varie pas quand on tourne l’analyseur seul. La lumière reçue est :', reponses: ['Non polarisée, c’est certain', 'Circulaire, c’est certain', 'Circulaire ou non polarisée'], bonne: 2,
    juste: 'L’analyseur seul ne sépare pas ces deux cas. Une lame λ/4 placée avant lui tranche : elle rend la lumière circulaire rectiligne, donc on peut l’éteindre.',
    faux: 'Revoir l’étape 1 : le laser non polarisé donnait aussi une intensité constante.' },
  { bouton: '6. Jeu', titre: '6. La lumière inconnue', elements: ['A'], angles: { A: 0, P: 0, L2: 0, L4: 0 }, ymax: 2, jeu: true,
    axeX: 'Angle de l’analyseur (°)',
    intro: 'Une source inconnue remplace le laser. Le champ E est caché jusqu’à la correction. Trouver la polarisation de la lumière qui sort de la source.',
    consignes: [
      { t: 'Prendre les éléments utiles sur l’étagère et les poser sur le banc. Une seule lame à la fois.' },
      { t: 'Tourner les montures et relever des points.' },
      { t: 'Choisir une réponse à droite, puis Valider. Une seule tentative par lumière.' },
      { t: 'Niveau 2 : donner aussi l’angle (à ' + TOL_ANGLE + '° près) et le sens.' }
    ] },
  { id: 'BILAN', bouton: '7. Bilan', titre: '7. Bilan du TP', elements: [], angles: {}, ymax: 2, bilan: true,
    intro: 'Le tableau en face réunit les mesures, les réponses et les scores obtenus depuis le début.',
    consignes: [
      { t: 'Une partie reste « non terminée » tant que sa question n’a pas reçu de réponse valable. On peut y revenir par le menu.' },
      { t: 'Refaire une partie jusqu’au bout remplace son résultat.' },
      { t: 'Pour garder une trace, faire une capture d’écran du tableau avec le casque avant de fermer la page.' },
      { t: 'Avant l’étudiant suivant, appuyer deux fois sur « Nouvel étudiant ».' }
    ] }
];
var AIDE_JEU = [
  'Analyseur seul : une extinction → rectiligne. Le grand axe de la lumière donne le maximum.',
  'I constante → circulaire ou non polarisée. Ajouter la lame λ/4 : une extinction apparaît → circulaire.',
  'I varie sans s’annuler → elliptique ou partiellement polarisée. Mettre l’axe rapide de la λ/4 sur le maximum : une extinction apparaît → elliptique.',
  'Sens : après la λ/4 réglée ainsi, la lumière est rectiligne. Si sa direction est à un angle plus grand que l’axe rapide (entre 0° et +45°) → droite, plus petit → gauche.',
  'Angles comptés depuis la verticale, dans le sens inverse des aiguilles d’une montre face à la lumière. Droite : E tourne dans le sens des aiguilles d’une montre.'
];
var ELEMENTS = {
  P: { nom: 'Polariseur', type: 'P' }, A: { nom: 'Analyseur', type: 'P' },
  L2: { nom: 'Lame λ/2', type: 'L2', rapide: true }, L4: { nom: 'Lame λ/4', type: 'L4', rapide: true }
};
function hasard(l) { return l[Math.floor(Math.random() * l.length)]; }

// ============ LE TP ============
AFRAME.registerComponent('tp-polarisation', {
  init: function () {
    var self = this, sc = this.el.sceneEl;
    this.points = []; this.sale = {}; this.dernier = {}; this.vus = {}; this.courbe = false; this.champ = true;
    this.fini = []; this.bilan = { debut: Date.now(), parties: {}, jeu: [] }; this.pret = false; this.niveau = 1; this.score = 0; this.sur = 0; this.numero = 0;
    this.actifs = []; this.I = 0;
    if (sc.hasLoaded) this.demarrer(); else sc.addEventListener('loaded', function () { self.demarrer(); }, { once: true });
  },
  demarrer: function () {
    var self = this, $ = this.$ = function (s) { return document.querySelector(s); };
    function clic(id, f) { $(id).addEventListener('appui', f); }
    this.toiles = {};
    ['consignes', 'graphe', 'etats', 'question', 'detecteur'].forEach(function (n) { self.toiles[n] = $('#t-' + n).components['toile-vr']; });
    this.mont = {};
    Object.keys(ELEMENTS).forEach(function (n) {
      self.mont[n] = { axe: $('#m-' + n).components.prenable, pied: $('#s-' + n).components.prenable };
      self.toiles['e' + n] = $('#e-' + n).components['toile-vr'];
      $('#m-' + n).addEventListener('reglage', function () { self.calculer(); });
      $('#s-' + n).addEventListener('reglage', function () { self.calculer(); });
    });
    this.faisceaux = [0, 1, 2, 3].map(function (i) { return $('#faisceau-' + i); });
    ETAPES.forEach(function (e, i) { clic('#nav-' + i, function () { self.ouvrir(i); }); });
    clic('#btn-partie', function () { self.ouvrir((self.n + 1) % ETAPES.length); });
    // réglage fin de chaque monture : boutons −10, −1, +1, +10, et molette sur PC
    Object.keys(this.mont).forEach(function (k) {
      [-10, -1, 1, 10].forEach(function (d, i) { clic('#pm-' + k + '-' + i, function () { var a = self.mont[k].axe; a.regler({ angle: a.angle + d }); }); });
    });
    this.el.sceneEl.canvas.addEventListener('wheel', function (e) {
      var c = PCMODE.actif() && $('#rig').components.manettes.D.survol, d = e.deltaY || e.deltaX;
      if (c && d && c.data && c.data.mode === 'rotation') c.regler({ angle: c.angle + (d < 0 ? 1 : -1) * (e.shiftKey ? 10 : 1) });
    });
    // en mettant le casque, on commence par le test du laser si rien n'est encore fait
    this.el.sceneEl.addEventListener('enter-vr', function () { if (self.n && !self.faites && !self.points.length && !self.e.jeu) self.ouvrir(0); });
    clic('#btn-relever', function () { self.relever(); });
    clic('#btn-effacer', function () { self.points = []; self.message(''); self.marquer('graphe', 'consignes'); });
    clic('#btn-courbe', function () { self.basculerCourbe(); });
    clic('#btn-champ', function () { self.champ = !self.champ; self.calculer(); self.boutons(); });
    clic('#btn-recommencer', function () { self.ouvrir(self.n); });
    [0, 1, 2].forEach(function (i) { clic('#rep-' + i, function () { self.repondre(i); }); });
    clic('#btn-nouveau', function () {              // deux appuis, pour ne pas effacer par erreur
      if (!self.sur2) { self.sur2 = true; self.boutons(); return; }
      self.fini = []; self.bilan = { debut: Date.now(), parties: {}, jeu: [] }; self.ouvrir(0);
    });
    clic('#btn-laser', function () { self.ouvrir(0); });
    ['P', 'L2', 'L4'].forEach(function (n) { clic('#pose-' + n, function () { self.poser(n); }); });
    ['rect', 'circ', 'ell', 'part', 'nat'].forEach(function (t) { clic('#type-' + t, function () { self.choisir('type', t); }); });
    // étagère : on prend un élément et on le lâche près de sa place ; un simple clic le pose aussi
    this.places = { P: this.x('P'), L2: this.x('L2'), L4: this.x('L4') }; this.main = {};
    ['P', 'L2', 'L4'].forEach(function (k) {
      $('#i-' + k).addEventListener('prise', function () { self.main[k] = { t: performance.now(), d: 9 }; });
      $('#i-' + k).addEventListener('lache', function () {
        var m = self.main[k]; delete self.main[k];
        if (!m || self.actifs.indexOf(k) >= 0) return;
        if (m.d < 0.4 || performance.now() - m.t < 400) self.poser(k);
        else self.message('Lâcher l’élément plus près de sa place sur le banc.', JAUNE);
      });
      clic('#rt-' + k, function () { if (self.actifs.indexOf(k) >= 0) self.poser(k); });
    });
    clic('#sens-g', function () { self.choisir('sens', 1); });
    clic('#sens-d', function () { self.choisir('sens', -1); });
    [-10, -1, 1, 10].forEach(function (d, i) { clic('#ang-' + i, function () { self.choisir('angle', POLA.mod(self.rep.angle + d, 180)); }); });
    clic('#btn-niveau', function () { if (self.corrige || self.numero === 1) { self.niveau = 3 - self.niveau; self.score = self.sur = self.numero = 0; self.tirer(); } else self.message('Terminer d’abord cette lumière.', JAUNE); });
    clic('#btn-valider', function () { self.valider(); });
    clic('#btn-suivante', function () { self.tirer(); });
    clic('#btn-aide', function () { self.aide = !self.aide; self.boutons(); self.marquer('consignes'); });
    this.el.sceneEl.addEventListener('bouton-a', function () { self.relever(); });
    this.pret = true;
    this.ouvrir(0);
  },

  // --- étape et éléments ---
  ouvrir: function (n) {
    var e = ETAPES[n], self = this;
    this.n = n; this.e = e; this.faites = 0; this.repondu = false; this.points = []; this.courbe = false; this.vus = {}; this.dernierBin = null; this.aide = false;
    this.rec = null; this.sur2 = false;
    this.msg = ''; this.pret = false;                // un seul calcul à la fin
    this.actifs = e.elements.slice();
    Object.keys(this.mont).forEach(function (k) { self.mont[k].axe.remettre(); self.mont[k].pied.remettre(); });
    Object.keys(e.angles).forEach(function (k) { self.mont[k].axe.regler({ angle: e.angles[k] }); });
    // lignes neutres : l'axe rapide est décalé au hasard par rapport au zéro de la monture
    this.deca = { L2: 0, L4: 0 };
    if (e.id === 'LN') ['L2', 'L4'].forEach(function (k) { self.deca[k] = 10 + Math.floor(Math.random() * 71) + hasard([0, 90]); });
    this.src = { type: 'nat', etat: POLA.source(P_LASER, 0, 0, 0) };
    if (n === 0 && Math.random() < 0.5) {
      var p = hasard([0.3, 0.4, 0.5, 0.6, 0.7]), psi = 10 * Math.floor(Math.random() * 18);
      this.src = { type: 'part', p: p, psi: psi, etat: POLA.source(P_LASER, p, psi, 0) };
    }
    this.pret = true;
    if (e.jeu) { this.score = this.sur = this.numero = 0; this.tirer(); return; }
    this.montrerElements(); this.boutons(); this.calculer(); this.toutMarquer();
  },
  montrer: function (id, oui) {                     // caché = invisible et hors de portée du laser
    var o = this.$(id).object3D; if (o.userData.y0 === undefined) o.userData.y0 = o.position.y;
    o.visible = !!oui; o.position.y = o.userData.y0 - (oui ? 0 : 50);
  },
  montrerElements: function () {
    for (var k in this.mont) {
      var oui = this.actifs.indexOf(k) >= 0, m = this.mont[k];
      if (!oui) { if (m.axe.tenuPar) m.axe.tenuPar.lacher(); if (m.pied.tenuPar) m.pied.tenuPar.lacher(); }
      this.montrer('#w-' + k, oui);
    }
  },
  poser: function (n) {
    var a = this.actifs, i = a.indexOf(n);
    if (i >= 0) a.splice(i, 1);
    else {
      if (n === 'L2' || n === 'L4') { var j = a.indexOf(n === 'L2' ? 'L4' : 'L2'); if (j >= 0) a.splice(j, 1); }   // une seule lame à la fois
      a.push(n);
    }
    this.actifs = ['P', 'L2', 'L4', 'A'].filter(function (k) { return a.indexOf(k) >= 0; });
    if (!this.e.jeu && !this.repondu) this.msg = '';
    this.montrerElements(); this.boutons(); this.calculer(); this.toutMarquer();
  },
  boutons: function () {
    var e = this.e, self = this, B = function (id, v) { self.$(id).setAttribute('bouton-vr', v); }, i, bleu = '#2f7fd0', vert = '#23804a', gris = '#4a5a6c';
    ETAPES.forEach(function (x, k) { B('#nav-' + k, { texte: x.bouton + (self.fini[k] ? ' ✓' : ''), couleur: k === self.n ? vert : bleu }); });
    var cache = e.jeu && !this.corrige;
    B('#btn-champ', { texte: cache ? 'Champ E : caché' : 'Champ E : ' + (this.champ ? 'oui' : 'non'), couleur: cache ? gris : this.champ ? vert : gris });
    B('#btn-partie', { texte: this.n === ETAPES.length - 1 ? 'Retour partie 1' : 'Partie suivante ▶' });
    B('#btn-courbe', { texte: 'Courbe : ' + (this.courbe ? 'oui' : 'non'), couleur: this.courbe ? vert : gris });
    var tp = !e.bilan;
    this.montrer('#g-quiz', !e.jeu && tp); this.montrer('#g-bilan', e.bilan);
    ['#btn-relever', '#btn-effacer', '#btn-courbe', '#btn-champ', '#btn-recommencer'].forEach(function (b) { self.montrer(b, tp); });
    B('#btn-nouveau', { texte: this.sur2 ? 'Confirmer : tout effacer' : 'Nouvel étudiant', couleur: this.sur2 ? '#b04a5a' : gris });
    if (e.bilan) { this.montrer('#g-jeu', false); this.montrer('#g-pose', false); this.montrer('#etagere', false); this.montrer('#place', false); this.reperes(); return; } this.montrer('#g-jeu', e.jeu); this.montrer('#g-pose', e.jeu || e.id === 'LN'); this.montrer('#pose-P', e.jeu); this.reperes();
    var libre = e.jeu || e.id === 'LN';
    this.montrer('#etagere', libre); this.montrer('#place', libre && !this.lameActive());
    ['P', 'L2', 'L4'].forEach(function (k) { self.montrer('#iw-' + k, self.actifs.indexOf(k) < 0 && (k !== 'P' || e.jeu)); self.montrer('#rt-' + k, e.jeu || (libre && k !== 'P')); });
    ['P', 'L2', 'L4'].forEach(function (k) { var o = self.actifs.indexOf(k) >= 0; B('#pose-' + k, { texte: (o ? 'Retirer ' : 'Poser ') + ELEMENTS[k].nom.toLowerCase(), couleur: o ? vert : bleu }); });
    if (!e.jeu) {
      for (i = 0; i < 3; i++) {
        this.montrer('#rep-' + i, i < e.reponses.length);
        if (i < e.reponses.length) B('#rep-' + i, { texte: e.reponses[i], couleur: this.repondu && i === this.bonne() ? vert : bleu });
      }
      this.montrer('#btn-laser', this.n === 0 && this.repondu);
      return;
    }
    var r = this.rep, t = r.type, n2 = this.niveau === 2;
    ['rect', 'circ', 'ell', 'part', 'nat'].forEach(function (k) { B('#type-' + k, { couleur: t === k ? vert : bleu }); });
    this.montrer('#g-angle', n2 && aAngle(t)); this.montrer('#g-sens', n2 && aSens(t));
    this.$('#v-angle').setAttribute('texte-vr', 'value', 'Angle : ' + r.angle + '°');
    B('#sens-g', { couleur: r.sens === 1 ? vert : bleu }); B('#sens-d', { couleur: r.sens === -1 ? vert : bleu });
    B('#btn-niveau', { texte: 'Niveau ' + this.niveau + ' (changer)' });
    B('#btn-aide', { texte: this.aide ? 'Fermer l’aide' : 'Aide', couleur: this.aide ? vert : gris });
    this.montrer('#btn-valider', !this.corrige); this.montrer('#btn-suivante', this.corrige);
  },

  // --- mesure ---
  angle: function (k) { return this.mont[k].axe.angle; },
  x: function (k) { return this.mont[k].pied.el.object3D.position.x; },
  liste: function (remplace) {                      // éléments actifs, avec un angle imposé si besoin
    var self = this;
    return this.actifs.map(function (k) { return { type: ELEMENTS[k].type, angle: (remplace && remplace[k] !== undefined ? remplace[k] : self.angle(k)) + (self.deca[k] || 0) }; });
  },
  lameActive: function () { return this.actifs.indexOf('L2') >= 0 ? 'L2' : this.actifs.indexOf('L4') >= 0 ? 'L4' : null; },
  croises: function () { return POLA.ecart(this.angle('A'), this.angle('P')) === 90; },
  neutres: function (k) { return this.points.filter(function (p) { return p.s === ELEMENTS[k].nom && p.neutre; }).length; },
  reperes: function () {                            // trait de l'axe rapide : caché tant qu'on cherche les lignes neutres
    var self = this, ln = this.e.id === 'LN';
    ['L2', 'L4'].forEach(function (k) {
      var o = self.$('#x-' + k).object3D; o.rotation.x = self.deca[k] * Math.PI / 180; o.visible = !ln || self.repondu;
      self.$('#lent-' + k).object3D.visible = ln;
    });
  },
  alpha: function () { var l = this.lameActive(); return l ? POLA.mod(this.angle(l) - this.angle('P'), 180) : 0; },
  abscisse: function () {
    if (this.n === 0) return POLA.mod(this.angle('P'), 180);
    if (this.e.jeu) return POLA.mod(this.angle('A'), 180);
    if (this.e.id === 'LN') return POLA.mod(this.angle(this.lameActive() || 'L2'), 180);
    if (this.e.id === 'L2') return this.alpha() % 90;
    return POLA.mod(this.angle('A') - this.angle('P'), 180);
  },
  ordonnee: function () { return this.e.id === 'L2' ? POLA.mod(this.angle('A') - this.angle('P') - 90, 180) : this.I; },
  serie: function () {                              // les points d'un même réglage forment une série
    if (this.e.id === 'L4') return 'α = ' + this.alpha() + '°';
    if (this.e.id === 'LN') return this.lameActive() ? ELEMENTS[this.lameActive()].nom : '';
    if (!this.e.jeu) return '';
    var self = this, l = this.actifs.filter(function (k) { return k !== 'A'; }).map(function (k) { return ELEMENTS[k].nom + ' à ' + POLA.mod(self.angle(k), 180) + '°'; });
    return l.length ? l.join(', ') : 'Analyseur seul';
  },
  intensite: function (remplace) { var l = POLA.chaine(this.src.etat, this.liste(remplace)); return l[l.length - 1].S[0]; },
  theorie: function (x) {
    if (this.n === 0) return this.intensite({ P: x });
    if (this.e.id === 'L2') return 2 * x;
    if (this.e.id === 'LN') { var o = {}; o[this.lameActive()] = x; return this.intensite(o); }
    return this.intensite({ A: this.e.jeu ? x : this.angle('P') + x });
  },
  revele: function () { return this.e.jeu ? this.corrige : this.n !== 0 || this.repondu; },   // la source est-elle connue ?
  nbPoints: function () { var s = this.serie(); return this.points.filter(function (p) { return p.s === s; }).length; },
  nbLame: function () { return this.points.filter(function (p) { return p.x !== 0; }).length; },
  explore: function () { return Object.keys(this.vus).length; },
  trou: function () {                               // plus grand intervalle sans mesure sur 180°
    var l = this.points.map(function (p) { return p.x; }).sort(function (a, b) { return a - b; }), m = 0;
    for (var i = 0; i < l.length; i++) m = Math.max(m, i ? l[i] - l[i - 1] : l[0] + 180 - l[l.length - 1]);
    return m;
  },
  calculer: function () {
    if (!this.pret) return;
    var self = this, a = this.actifs, xs = [-1.0], i, L = POLA.chaine(this.src.etat, this.liste());
    this.etats = L; this.I = L[L.length - 1].S[0];
    a.forEach(function (k) { xs.push(self.x(k)); }); xs.push(1.05);
    var seg = [];
    for (i = 0; i < 4; i++) {
      var f = this.faisceaux[i].object3D, ok = i < L.length && L[i].S[0] > 1e-5;
      f.visible = ok; if (!ok) { if (i < L.length) seg.push({ x1: xs[i], x2: xs[i + 1], etat: L[i], cache: true }); continue; }
      f.position.x = (xs[i] + xs[i + 1]) / 2; f.scale.y = xs[i + 1] - xs[i];
      f.children[0].material.opacity = 0.12 + 0.78 * Math.sqrt(L[i].S[0] / P_LASER);
      seg.push({ x1: xs[i], x2: xs[i + 1], etat: L[i], cache: i === 0 && !this.revele() });
    }
    var ch = this.$('#champ'); ch.components['champ-e'].regler(seg);
    ch.object3D.visible = this.champ && (!this.e.jeu || this.corrige);
    if (this.n === 0) {                             // secteurs de 10° parcourus par le polariseur
      var b = Math.floor(this.angle('P') / 10), d = this.dernierBin === null ? b : this.dernierBin, s = b < d ? -1 : 1;
      for (i = d; ; i += s) { this.vus[POLA.mod(i, 18)] = 1; if (i === b) break; }
      this.dernierBin = b;
    }
    this.verifier();
    this.marquer('detecteur', 'etats', 'graphe', 'eP', 'eA', 'eL2', 'eL4');
  },
  relever: function () {
    if (!this.pret || this.e.bilan) return;
    if (this.e.id === 'L2' && this.I > 1e-4) { this.message('Chercher d’abord l’extinction (I = 0) avec l’analyseur, puis relever.', JAUNE); return; }
    if (this.e.id === 'LN') {
      if (!this.lameActive()) { this.message('Poser d’abord une lame.', JAUNE); return; }
      if (!this.croises()) { this.message('Recroiser d’abord polariseur et analyseur (90° entre leurs axes).', JAUNE); return; }
    }
    var p = { x: this.abscisse(), y: this.ordonnee(), s: this.serie(), neutre: this.e.id === 'LN' && this.I < 1e-4 };
    this.points = this.points.filter(function (q) { return q.x !== p.x || q.s !== p.s; }); this.points.push(p); this.noter();
    if (!this.repondu && !this.e.jeu) this.message('');
    this.verifier(); this.marquer('graphe');
  },
  basculerCourbe: function () {
    if (!this.courbe && (!this.revele() || ((this.e.id === 'L2' || this.e.id === 'LN') && !this.repondu))) { this.message('La courbe théorique sera disponible après la réponse.', JAUNE); return; }
    this.courbe = !this.courbe; this.verifier(); this.boutons(); this.marquer('graphe');
  },
  verifier: function () {
    var c = this.e.consignes, f = this.faites;
    if (this.e.jeu) return;
    while (f < c.length && c[f].ok && c[f].ok(this)) f++;
    if (f !== this.faites) { this.faites = f; this.marquer('consignes', 'question'); }
  },

  // --- questions des étapes 1 à 5 ---
  bonne: function () { return this.n === 0 ? (this.src.type === 'nat' ? 0 : 1) : this.e.bonne; },
  repondre: function (i) {
    var e = this.e, c = e.consignes, juste = i === this.bonne(), t;
    if (this.repondu || this.e.bilan) return;
    if (!c[this.faites] || !c[this.faites].quiz) { this.message('Terminer d’abord les consignes, à gauche.', JAUNE); return; }
    this.noter(juste);
    if (this.n === 0) {
      t = this.src.type === 'nat'
        ? 'Laser non polarisé : I est constante, T = 0. Une lumière circulaire donnerait le même résultat : l’étape 5 montre comment les distinguer.'
        : 'Laser partiellement polarisé : T = ' + virgule(this.src.p, 2) + ', maximum à ' + this.src.psi + '°.';
      this.message((juste ? 'Exact. ' : 'Non. ') + t, juste ? VERT : ROUGE);
    } else if (!juste) { this.message('Non. ' + e.faux, ROUGE); return; }
    else this.message('Exact. ' + e.juste, VERT);
    this.repondu = true; this.faites = c.length; if (juste) this.fini[this.n] = true;
    this.boutons(); this.calculer(); this.toutMarquer();
  },
  // --- bilan : mesures et réponses de chaque partie, gardées jusqu'à « Nouvel étudiant » ---
  // Une partie déjà terminée n'est remplacée que par une nouvelle partie terminée.
  noter: function (juste) {
    var P = this.bilan.parties, k = this.n, x = this.rec, vieux;
    if (this.e.jeu || this.repondu) return;
    if (!x) x = this.rec = { points: [], essais: 0, juste: false, fini: false, src: this.src };
    x.points = this.points.slice();
    if (juste !== undefined) { x.essais++; x.juste = juste; x.fini = juste || k === 0; }
    vieux = P[k]; if (!vieux || !vieux.fini || x.fini) P[k] = x;
  },
  resume: function (k) {                            // mesures d'une partie, en une ligne
    var x = this.bilan.parties[k], id = ETAPES[k].id, p = x ? x.points : [], v = function (a) { return virgule(a, 3); };
    var ys = function (l) { return l.map(function (q) { return q.y; }); }, max = function (l) { return Math.max.apply(0, ys(l)); }, min = function (l) { return Math.min.apply(0, ys(l)); };
    var serie = function (n) { return p.filter(function (q) { return q.s === n; }); };
    if (!p.length) return 'Aucune mesure.';
    if (k === 0) return p.length + (p.length > 1 ? ' points. ' : ' point. ') + 'Imax = ' + v(max(p)) + ' mW, Imin = ' + v(min(p)) + ' mW, T mesuré = ' + virgule((max(p) - min(p)) / (max(p) + min(p)), 2) + '.';
    if (k === 1) {
      var de = function (a) { var q = p.filter(function (q) { return q.x === a; })[0]; return q ? v(q.y) + ' mW' : 'non relevé'; };
      return p.length + (p.length > 1 ? ' points. ' : ' point. ') + 'I₀ (θ = 0°) : ' + de(0) + '. θ = 60° : ' + de(60) + '. θ = 90° : ' + de(90) + '.';
    }
    if (id === 'LN') return ['L2', 'L4'].map(function (n) {
      var l = serie(ELEMENTS[n].nom).filter(function (q) { return q.neutre; }).map(function (q) { return q.x; }).sort(function (a, b) { return a - b; });
      return ELEMENTS[n].nom + ' : ' + (l.length ? 'extinctions à ' + l.join('° et ') + '°' : 'non mesurée');
    }).join('. ') + '.';
    if (id === 'L2') { var l2 = p.slice().sort(function (a, b) { return a.x - b.x; });
      return 'α → rotation : ' + l2.slice(0, 6).map(function (q) { return q.x + '° → ' + q.y + '°'; }).join(', ') + (l2.length > 6 ? '…' : '.'); }
    var noms = []; p.forEach(function (q) { if (noms.indexOf(q.s) < 0) noms.push(q.s); });
    noms = noms.filter(function (n) { return serie(n).length > 1; }).slice(-3);
    return noms.length ? noms.map(function (n) { var l = serie(n); return n + (max(l) - min(l) < 1e-3 ? ' : I constante, ' : ' : I de ' + v(min(l)) + ' à ') + v(max(l)) + ' mW'; }).join('. ') + '.' : p.length + ' points.';
  },
  verdict: function (k) {
    var x = this.bilan.parties[k];
    if (!x) return ['Non commencée', ENCRE2];
    if (!x.fini) return ['Non terminée' + (x.essais ? ', ' + x.essais + ' essai' + (x.essais > 1 ? 's' : '') : ''), JAUNE];
    if (k === 0) return [x.juste ? '✓ Réponse juste' : '✗ Réponse fausse', x.juste ? VERT : ROUGE];
    return ['✓ Juste ' + (x.essais === 1 ? 'au 1er essai' : 'après ' + x.essais + ' essais'), x.essais === 1 ? VERT : JAUNE];
  },
  jeuNiveau: function (n) {
    var l = this.bilan.jeu.filter(function (q) { return q.n === n; }), f = function (c) { return l.reduce(function (a, q) { return a + q[c]; }, 0); };
    return { nb: l.length, pts: f('pts'), sur: f('sur'), l: l };
  },
  dBilan: function (c, w, h) {
    var m = 36, self = this, y = 112, d = new Date(), mn = Math.max(1, Math.round((Date.now() - this.bilan.debut) / 60000));
    c.fillStyle = ENCRE; police(c, 42, true); c.fillText('Bilan du TP polarisation', m, 56);
    c.textAlign = 'right'; c.fillStyle = ENCRE2; police(c, 28);
    c.fillText(d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ', durée ' + mn + ' min', w - m, 54);
    var ligne = function (titre, v, texte) {
      c.strokeStyle = '#2a4058'; c.lineWidth = 2; c.beginPath(); c.moveTo(m, y - 32); c.lineTo(w - m, y - 32); c.stroke();
      c.textAlign = 'left'; c.fillStyle = ENCRE; police(c, 32, true); c.fillText(titre, m, y + 6);
      c.textAlign = 'right'; c.fillStyle = v[1]; police(c, 30, true); c.fillText(v[0], w - m, y + 6);
      c.textAlign = 'left'; c.fillStyle = ENCRE2; police(c, 29); c.fillText(texte, m, y + 46, w - 2 * m); y += 101;
    };
    ETAPES.forEach(function (e, k) {
      if (e.jeu || e.bilan) return;
      var x = self.bilan.parties[k], t = self.resume(k);
      if (k === 0 && x && x.fini) t += x.src.type === 'nat' ? ' Laser non polarisé.' : ' Laser partiellement polarisé, T = ' + virgule(x.src.p, 2) + '.';
      ligne(e.bouton, self.verdict(k), t);
    });
    var a = this.jeuNiveau(1), b = this.jeuNiveau(2), nb = a.nb + b.nb;
    var det = function (n, z) { return 'Niveau ' + n + ' : ' + (z.nb ? z.pts + ' / ' + z.sur + ' sur ' + z.nb + ' lumière' + (z.nb > 1 ? 's' : '') : 'non joué'); };
    var rate = {}; this.bilan.jeu.forEach(function (q) { if (!q.ok) rate[NOMS[q.t]] = 1; });
    ligne('6. Jeu', nb ? ['Score ' + (a.pts + b.pts) + ' / ' + (a.sur + b.sur), a.pts + b.pts === a.sur + b.sur ? VERT : JAUNE] : ['Non commencé', ENCRE2],
      det(1, a) + '.  ' + det(2, b) + '.' + (Object.keys(rate).length ? '  À revoir : ' + Object.keys(rate).join(', ') + '.' : ''));
  },
  dSynthese: function (c, w, h) {
    var self = this, f = 0, u = 0, m = 36, a = this.jeuNiveau(1), b = this.jeuNiveau(2);
    [0, 1, 2, 3, 4].forEach(function (k) { var x = self.bilan.parties[k]; if (x && x.fini) { f++; if (x.juste && x.essais === 1) u++; } });
    c.fillStyle = ENCRE; police(c, 38, true); c.fillText('En résumé', m, 56); police(c, 34);
    c.fillText('Parties terminées : ' + f + ' / 5', m, 116); c.fillText('Réponses justes au 1er essai : ' + u + ' / 5', m, 166);
    c.fillText('Score du jeu : ' + (a.nb + b.nb ? (a.pts + b.pts) + ' / ' + (a.sur + b.sur) : 'non joué'), m, 216);
  },

  message: function (t, col) { this.msg = t; this.msgCol = col || ENCRE; this.marquer('question'); },

  // --- jeu ---
  tirer: function () {
    var avant = this.src && this.src.jeu ? this.src.type : '', t, p = 1, psi = 5 * Math.floor(Math.random() * 36), chi = 0, s = hasard([1, -1]);
    do t = hasard(['rect', 'circ', 'ell', 'part', 'nat']); while (t === avant);
    if (t === 'nat') p = 0;
    if (t === 'part') p = hasard([0.3, 0.4, 0.5, 0.6, 0.7]);
    if (t === 'circ') { chi = 45 * s; psi = 0; }
    if (t === 'ell') chi = s * hasard([15, 20, 25, 30]);
    this.src = { jeu: true, type: t, p: p, psi: psi, chi: chi, sens: s, etat: POLA.source(P_LASER, p, psi, chi) };
    this.corrige = false; this.rep = { type: '', angle: 0, sens: 0 }; this.points = []; this.courbe = false; this.numero++; this.message('');
    this.montrerElements(); this.boutons(); this.calculer(); this.toutMarquer();
  },
  choisir: function (quoi, v) { if (this.corrige) return; this.rep[quoi] = v; this.message(''); this.boutons(); },
  valider: function () {
    var r = this.rep, s = this.src, t = s.type, n2 = this.niveau === 2, m;
    if (this.corrige) return;
    if (!r.type) { this.message('Choisir d’abord un type de polarisation.', JAUNE); return; }
    if (n2 && aSens(r.type) && !r.sens) { this.message('Choisir aussi le sens : gauche ou droite.', JAUNE); return; }
    var s0 = this.score, d0 = this.sur, okT = r.type === t, okA = okT && POLA.ecart(r.angle, s.psi) <= TOL_ANGLE, okS = okT && r.sens === s.sens;
    this.sur++; if (okT) this.score++;
    if (n2 && aAngle(t)) { this.sur++; if (okA) this.score++; }
    if (n2 && aSens(t)) { this.sur++; if (okS) this.score++; }
    var tout = okT && (!n2 || ((!aAngle(t) || okA) && (!aSens(t) || okS)));
    this.bilan.jeu.push({ n: this.niveau, t: t, ok: tout, pts: this.score - s0, sur: this.sur - d0 });
    m = (tout ? 'Exact. ' : okT ? 'Type exact, mais pas tout. ' : 'Non. ') + 'Lumière ' + NOMS[t];
    if (aSens(t)) m += s.sens > 0 ? ' gauche' : ' droite';
    if (aAngle(t)) m += (t === 'rect' ? ', direction ' : ', grand axe ') + s.psi + '°';
    if (t === 'part') m += ', T = ' + virgule(s.p, 2);
    m += '. ' + { rect: 'L’analyseur seul donne une extinction.', circ: 'I constante, mais extinction possible avec la λ/4.', nat: 'I constante, même avec la λ/4.',
      ell: 'Pas d’extinction seule, mais une extinction avec la λ/4 sur le grand axe.', part: 'Aucune extinction, même avec la λ/4.' }[t];
    this.corrige = true; this.message(m, tout ? VERT : okT ? JAUNE : ROUGE);
    this.boutons(); this.calculer(); this.toutMarquer();
  },

  // --- affichage : au plus un écran redessiné par image, pour rester fluide dans le casque ---
  marquer: function () { for (var i = 0; i < arguments.length; i++) this.sale[arguments[i]] = true; },
  toutMarquer: function () { this.marquer('detecteur', 'etats', 'graphe', 'consignes', 'question', 'eP', 'eA', 'eL2', 'eL4'); },
  tick: function (t) {
    if (!this.pret) return;
    for (var n in this.main) {                      // distance entre l'élément tenu et sa place
      var v = this.v || (this.v = new THREE.Vector3()), w = this.w || (this.w = new THREE.Vector3());
      this.main[n].d = this.el.object3D.localToWorld(w.set(this.places[n], 1.2, 0)).distanceTo(this.$('#i-' + n).object3D.getWorldPosition(v));
    }
    var o = ['detecteur', 'eP', 'eA', 'eL2', 'eL4', 'graphe', 'etats', 'consignes', 'question'], self = this, k, i;
    for (i = 0; i < o.length; i++) {
      k = o[i];
      if (!this.sale[k] || t - (this.dernier[k] || -1e9) < 80) continue;
      this.sale[k] = false; this.dernier[k] = t;
      this.toiles[k].dessiner(function (c, w, h) { if (k[0] === 'e' && k !== 'etats') self.dEtiquette(c, w, h, k.slice(1)); else self['d_' + k](c, w, h); });
      return;
    }
  },
  dEtiquette: function (c, w, h, k) {
    var e = ELEMENTS[k]; c.textAlign = 'center'; c.fillStyle = ENCRE2; police(c, h * 0.27); c.fillText(e.rapide ? e.nom + (this.e.id === 'LN' ? ', monture' : ', axe rapide') : e.nom, w / 2, h * 0.34, w * 0.94);
    c.fillStyle = ENCRE; police(c, h * 0.48, true); c.fillText(POLA.mod(this.angle(k), 360) + '°', w / 2, h * 0.85);
  },
  d_detecteur: function (c, w, h) {
    c.textAlign = 'center'; c.fillStyle = ENCRE2; police(c, h * 0.15); c.fillText('Détecteur', w / 2, h * 0.2);
    c.fillStyle = VERT; police(c, h * 0.34, true); c.fillText('I = ' + virgule(this.I, 4) + ' mW', w / 2, h * 0.58, w * 0.94);
    c.fillStyle = '#28405a'; c.fillRect(w * 0.06, h * 0.74, w * 0.88, h * 0.12);
    c.fillStyle = VERT; c.fillRect(w * 0.06, h * 0.74, w * 0.88 * Math.min(1, this.I / this.e.ymaxI()), h * 0.12);
  },
  d_consignes: function (c, w, h) {
    var e = this.e, m = 40, y = 66, self = this;
    c.fillStyle = ENCRE; police(c, 50, true); c.fillText(this.aide ? 'Aide : comment identifier' : e.titre, m, y); y += 52;
    if (!this.aide) { c.fillStyle = ENCRE2; police(c, 32); y = paragraphe(c, e.intro, m, y, w - 2 * m, 41) + 20; }
    (this.aide ? AIDE_JEU.map(function (t) { return { t: t }; }) : e.consignes).forEach(function (x, i) {
      var libre = e.jeu || e.bilan, fait = !libre && i < self.faites, ici = !libre && i === self.faites;
      c.fillStyle = fait ? VERT : ici ? JAUNE : libre ? ENCRE : ENCRE2; police(c, 34, ici || fait);
      c.fillText(fait ? '✓' : ici ? '▶' : self.aide ? '•' : (i + 1) + '.', m, y);
      c.fillStyle = fait ? ENCRE2 : ici || libre ? ENCRE : ENCRE2; police(c, 34, ici);
      y = paragraphe(c, x.t, m + 52, y, w - 2 * m - 52, 42) + 12;
    });
    if (!this.aide && !e.bilan) { c.fillStyle = ENCRE2; police(c, 28); c.fillText('Joystick en tenant une monture, ou boutons −1 / +1 : régler au degré.', m, h - 66, w - 2 * m); c.fillText('Pied : glisser sur le rail.  Bouton A ou X : relever le point.', m, h - 26, w - 2 * m); }
  },
  d_question: function (c, w, h) {
    if (this.e.bilan) { this.dSynthese(c, w, h); return; }
    var m = 36, y = 52, e = this.e, q = e.jeu ? (this.niveau === 1 ? 'Quel est le type de polarisation ?' : 'Quel type, quel angle, quel sens ?') : e.question;
    if (e.jeu) { c.fillStyle = ENCRE2; police(c, 32); c.fillText('Lumière n° ' + this.numero + '     Score : ' + this.score + ' / ' + this.sur, m, y); y += 48; }
    c.fillStyle = ENCRE; police(c, 38, true); y = paragraphe(c, q, m, y, w - 2 * m, 46) + 8;
    if (this.msg) { c.fillStyle = this.msgCol; police(c, 32); paragraphe(c, this.msg, m, y, w - 2 * m, 40); }
  },
  // une vignette par tronçon du faisceau : ce que voit un observateur face à la lumière
  d_etats: function (c, w, h) {
    var self = this, L = this.etats, n = 4, lw = w / n, cache = this.e.jeu && !this.corrige;
    c.textAlign = 'center'; c.fillStyle = ENCRE2; police(c, 27); c.fillText('Polarisation vue face à la lumière', w / 2, 36);
    L.forEach(function (e, i) {
      var cx = lw * (i + 0.5), cy = 168, R = 78, d = POLA.decrire(e), nc = cache || (i === 0 && !self.revele()), k, a, x, y, J = e.J, u;
      c.fillStyle = ENCRE; police(c, 28, true); c.fillText(i ? 'Après ' + ELEMENTS[self.actifs[i - 1]].nom.toLowerCase() : self.e.jeu ? 'Source' : 'Laser', cx, 76, lw - 12);
      c.strokeStyle = '#3a5068'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.stroke();
      if (nc) { c.fillStyle = JAUNE; police(c, 90, true); c.fillText('?', cx, cy + 32); return; }
      c.strokeStyle = JAUNE; c.fillStyle = JAUNE; c.lineWidth = 5;
      if (d.type === 'nat' || d.type === 'part') {      // des directions au hasard, plus longues sur l'axe favorisé
        c.lineWidth = 3;
        for (k = 0; k < 9; k++) { a = k * Math.PI / 9; u = 0.85 * R * Math.sqrt((1 + d.p * Math.cos(2 * (a - d.psi * Math.PI / 180))) / (1 + d.p));
          c.beginPath(); c.moveTo(cx - u * Math.sin(a), cy - u * Math.cos(a)); c.lineTo(cx + u * Math.sin(a), cy + u * Math.cos(a)); c.stroke(); }
      } else if (d.type !== 'eteint') {
        u = 0.9 * R / Math.sqrt(P_LASER / (self.e.jeu ? 1 : 2));
        var pt = function (f) { var co = Math.cos(f), si = Math.sin(f); return [cx - u * (J[2] * co - J[3] * si), cy - u * (J[0] * co - J[1] * si)]; };
        c.beginPath(); for (k = 0; k <= 72; k++) { a = pt(k * Math.PI / 36); if (k) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); } c.stroke();
        if (d.type !== 'rect') [0.9, 0.9 + Math.PI].forEach(function (f) {      // flèches du sens de rotation
          x = pt(f); y = pt(f + 0.05); a = Math.atan2(y[1] - x[1], y[0] - x[0]);
          c.save(); c.translate(x[0], x[1]); c.rotate(a); c.beginPath(); c.moveTo(15, 0); c.lineTo(-9, -12); c.lineTo(-9, 12); c.fill(); c.restore();
        });
      }
      var t = d.type === 'nat' || d.type === 'part' ? { nat: 'non polarisée', part: 'partiellement pol.' }[d.type] : NOMS[d.type];
      if (d.type === 'circ' || d.type === 'ell') t += d.chi > 0 ? ' gauche' : ' droite';
      c.fillStyle = ENCRE; police(c, 27); c.fillText(t, cx, 282, lw - 10);
      if (d.type === 'rect' || d.type === 'ell' || d.type === 'part') { c.fillStyle = ENCRE2; c.fillText((d.type === 'rect' ? '' : 'axe ') + Math.round(d.psi) % 180 + '°', cx, 314); }
    });
  },
  d_graphe: function (c, w, h) {
    if (this.e.bilan) { this.dBilan(c, w, h); return; }
    var e = this.e, self = this, g = 120, dr = 36, ha = 84, b = 96, X = e.xmax || 180, Y = e.ymax, W = w - g - dr, H = h - ha - b, i, v, s = this.serie();
    var px = function (x) { return g + x / X * W; }, py = function (y) { return ha + H - y / Y * H; };
    c.fillStyle = ENCRE; police(c, 32, true); c.fillText(e.axeY || 'Intensité I (mW)', 30, 46);
    c.textAlign = 'right'; police(c, 28);
    if (this.n === 0 && this.points.length > 1) { v = this.points.map(function (p) { return p.y; }); c.fillText('Relevés : Imax = ' + virgule(Math.max.apply(0, v), 3) + '   Imin = ' + virgule(Math.min.apply(0, v), 3), w - dr, 46); }
    else if (this.e.id === 'L2') c.fillText('Points relevés à l’extinction', w - dr, 46);
    else if (s) c.fillText(s, w - dr, 46);
    c.strokeStyle = '#2a4058'; c.lineWidth = 2; c.fillStyle = ENCRE2; police(c, 28);
    for (i = 0; i <= 4; i++) { v = Y * i / 4; c.beginPath(); c.moveTo(g, py(v)); c.lineTo(w - dr, py(v)); c.stroke(); c.textAlign = 'right'; c.fillText(Y > 10 ? v : virgule(v, 2), g - 14, py(v) + 10); }
    c.textAlign = 'center';
    for (i = 0; i <= 6; i++) { v = X * i / 6; c.beginPath(); c.moveTo(px(v), py(0)); c.lineTo(px(v), py(0) + 8); c.stroke(); c.fillText(v, px(v), py(0) + 38); }
    c.fillText(e.axeX, g + W / 2, h - 16);
    if (this.courbe && (e.id !== 'LN' || this.lameActive())) {
      c.strokeStyle = ENCRE; c.lineWidth = 4; c.beginPath();
      for (i = 0; i <= 90; i++) { v = X * i / 90; if (i) c.lineTo(px(v), py(this.theorie(v))); else c.moveTo(px(v), py(this.theorie(v))); }
      c.stroke();
    }
    // série du réglage actuel en bleu plein, séries précédentes en gris creux avec leur nom
    var noms = {};
    this.points.forEach(function (p) {
      var ici = self.e.id === 'L2' || p.s === s; c.beginPath(); c.arc(px(p.x), py(p.y), ici ? 11 : 8, 0, 7);
      c.fillStyle = ici ? BLEU : FOND; c.fill(); c.lineWidth = 3; c.strokeStyle = ici ? FOND : ENCRE2; c.stroke();
      if (!ici && (!noms[p.s] || p.x > noms[p.s].x)) noms[p.s] = p;
    });
    c.fillStyle = ENCRE2; police(c, 24); var pris = [];
    Object.keys(noms).slice(-4).forEach(function (k) {
      var p = noms[k], y = py(p.y) - 18, l = c.measureText(k).width; while (pris.some(function (q) { return Math.abs(q - y) < 26; })) y -= 26; pris.push(y);
      c.textAlign = 'left'; c.fillText(k, Math.max(g + 6, Math.min(w - dr - l, px(p.x) - l / 2)), Math.max(ha + 4, y));
    });
    // mesure en cours : anneau jaune
    if (e.id === 'LN' ? this.lameActive() : e.id !== 'L2' || this.I <= 1e-4) { c.strokeStyle = JAUNE; c.lineWidth = 4; c.beginPath(); c.arc(px(this.abscisse()), py(this.ordonnee()), 17, 0, 7); c.stroke(); }
  }
});
ETAPES.forEach(function (e) { e.ymaxI = function () { return e.ymax > 10 ? 1 : e.ymax; }; });
function aAngle(t) { return t === 'rect' || t === 'ell' || t === 'part'; }
function aSens(t) { return t === 'circ' || t === 'ell'; }
</script>
