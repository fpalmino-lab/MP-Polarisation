import re
T=open('template-vr-manettes.html',encoding='utf-8').read()
i=T.index('// ################ PARTIE 2'); j=T.index('<div id="aide-pc">'); k=T.index('  <!-- ===== DEBUT EXEMPLE'); r=T.index('  <!-- ===== RIG')
head=T[:i]
def sub(a,b):
    global head
    assert head.count(a)==1,a
    head=head.replace(a,b)
sub('<title>TP Polarisation VR</title>','<title>TP Polarisation en VR</title>')
head=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="TP de polarisation en réalité virtuelle pour Quest 3 et PC : test du laser, loi de Malus, lame demi-onde, lame quart d\'onde, puis un jeu où l\'on identifie une lumière inconnue.">',head)
sub('// TEMPLATE VR MANETTES - Mesures Physiques','// TP POLARISATION EN VR - Mesures Physiques')
sub('PARTIE 2 : logique du TP (exemple : loi de Malus). A remplacer.','PARTIE 2 : logique du TP polarisation (optique, étapes, jeu).')
sub('PARTIE 3 : la scène. A remplacer, sauf le bloc « rig » à la fin.','PARTIE 3 : la scène (banc, écrans, boutons), puis le bloc « rig ».')
sub("  tenir: function () {\n    var c = this.tenu, o = c.el.object3D, a, da;", """  // un cran par poussée du joystick de la main qui tient ; maintenu, il répète
  joystick: function () {
    var x = this.m.stick(this.gp, 0), t = performance.now(), s = Math.abs(x) > 0.5 ? Math.sign(x) : 0;
    if (!s) { this.sJ = 0; return 0; }
    if (s !== this.sJ) { this.sJ = s; this.tJ = t + 400; return s; }
    if (t > this.tJ) { this.tJ = t + 70; return s; }
    return 0;
  },
  tenir: function () {
    var c = this.tenu, o = c.el.object3D, a, da;""")
sub("      this.brut += da * 180 / Math.PI; c.regler({ angle: this.brut });", """      da *= 180 / Math.PI;
      if (PCMODE.actif()) { this.brut += da; c.regler({ angle: this.brut }); return; }
      // Manette : tremblement lissé, geste lent démultiplié (4 fois), geste rapide suivi à l'identique
      var t = performance.now(), dt = this.dt || 14, j = this.joystick(), cran = c.data.pas || 1, g;
      if (j) { this.brut = c.angle + j * cran; this.reste = 0; this.gel = t + 300; this.passe = []; c.regler({ angle: this.brut }); this.vibrer(0.2, 15); return; }
      if (t < this.gel) return;                    // la gâchette ou le joystick fait bouger la main : on n'en tient pas compte
      this.vit += (Math.abs(da) * 1000 / dt - this.vit) * Math.min(1, dt / 80);
      g = Math.max(0.25, Math.min(1, 0.25 + 0.75 * (this.vit - 25) / 65));
      this.reste += da * g; da = this.reste * (1 - Math.exp(-dt / 60)); this.reste -= da; this.brut += da;
      if (Math.abs(this.brut - c.angle) > 0.65 * cran) { c.regler({ angle: this.brut }); this.vibrer(0.12, 8); }
      this.passe.push({ t: t, a: c.angle }); while (this.passe.length > 1 && this.passe[1].t < t - 150) this.passe.shift();""")
sub("      this.brut = c.angle; this.qPrec.copy(this.q);", "      this.brut = c.angle; this.qPrec.copy(this.q);\n      this.vit = this.reste = 0; this.passe = []; this.sJ = 0; this.gel = performance.now() + 120;")
sub("    this.tenu = null; c.tenuPar = null;\n", """    this.tenu = null; c.tenuPar = null;
    // relâcher la gâchette fait tourner un peu la main : on revient à l'angle d'il y a 0,15 s
    if (c.data.mode === 'rotation' && !transfert && !PCMODE.actif() && this.passe.length && Math.abs(this.passe[0].a - c.angle) <= 5) c.regler({ angle: this.passe[0].a });
""")
sub("this.bord = (pc || hit.pres) && a !== null;", "this.bord = pc || (hit.pres && a !== null);")
sub("return x * x + y * y < 0.0016 ? null", "return x * x + y * y < (PCMODE.actif() ? 0.0001 : 0.0016) ? null")
sub("    this.gp = gp; this.lirePose();", "    this.gp = gp; this.dt = dt; this.lirePose();")
sub("      this.deplacer(g, d, dt / 1000);", """      // la main qui tourne une monture se sert de son joystick pour régler, pas pour se déplacer
      var tourne = function (m) { return m.tenu && m.tenu.data.mode === 'rotation'; };
      this.deplacer(tourne(this.G) ? null : g, tourne(this.D) ? null : d, dt / 1000);""")
# --- moteur : boutons rapprochés ---
sub("""        if (bts[i].object3D.getWorldPosition(w).distanceTo(this.pos) < 0.09) return { type: 'bouton', comp: bts[i].components['bouton-vr'], pres: true };
      }""", """        dist = bts[i].object3D.getWorldPosition(w).distanceTo(this.pos);
        if (dist < 0.09 && dist < bd) { bd = dist; best = bts[i].components['bouton-vr']; }   // le plus proche
      }
      if (best) return { type: 'bouton', comp: best, pres: true };""")
sub("hauteur: { default: 0.12 } },", "hauteur: { default: 0.12 }, delai: { default: 400 } },")
sub("if (t - this.dernier < 400) return false;", "if (t - this.dernier < this.data.delai) return false;")
sub("//  PARTIE 1 : moteur des manettes. A garder tel quel.", "//  PARTIE 1 : moteur des manettes. Rotation rendue plus précise par rapport au template (22/12/2026).")
def etagere():
    h='''
    <!-- Etagère derrière le banc : on y prend les éléments pour les poser sur le rail -->
    <a-entity id="etagere" position="0.67 0 -0.45">
      <a-box position="0 1.285 0" width="0.76" height="0.025" depth="0.16" color="#5a6c80"></a-box>
      <a-box position="0 0.64 0" width="0.06" height="1.28" depth="0.06" color="#3a4a5a"></a-box>
      <a-entity texte-vr="value: A POSER SUR LE BANC; width: 0.76; height: 0.05; taille: 0.034; color: #ffe14a; fond: #102030" position="0 1.185 0.085"></a-entity>
'''
    for k,x,c,t in [('L2',-.24,'#c78bff','Lame λ/2'),('L4',0,'#ffd24a','Lame λ/4'),('P',.24,'#5cc8ff','Polariseur')]:
        h+=f'''      <a-entity id="iw-{k}">
        <a-entity id="i-{k}" position="{x} 1.41 0" prenable="mode: libre; retour: true; attire: false; rayon: 0.12">
          <a-torus radius="0.095" radius-tubular="0.014" segments-tubular="32" color="{c}"></a-torus>
          <a-cylinder rotation="90 0 0" radius="0.09" height="0.006" color="{c}" material="transparent: true; opacity: 0.35; depthWrite: false"></a-cylinder>
        </a-entity>
        <a-entity texte-vr="value: {t}; width: 0.225; height: 0.055; taille: 0.04; fond: #102030" position="{x} 1.24 0.085"></a-entity>
      </a-entity>
'''
    return h+'''    </a-entity>
    <!-- Emplacement libre sur le rail -->
    <a-entity id="place" position="-0.15 1.2 0">
      <a-torus rotation="0 90 0" radius="0.15" radius-tubular="0.006" segments-tubular="40" material="shader: flat; color: #ffe14a; transparent: true; opacity: 0.6; depthWrite: false"></a-torus>
      <a-entity texte-vr="value: Poser la lame ici; width: 0.34; height: 0.07; taille: 0.042; color: #ffe14a; fond: #102030" position="0 0.25 0" rotation="0 44 0"></a-entity>
    </a-entity>
'''
def mont(k,x,coul,rot,plate):
    if plate:
        axe=f'''<a-box position="0 0.15 0" width="0.042" height="0.03" depth="0.012" color="#ffffff"></a-box>
          <a-entity id="x-{k}">
            <a-box width="0.012" height="0.2" depth="0.01" color="{coul}"></a-box>
            <a-cone position="0 0.115 0" radius-bottom="0.017" radius-top="0" height="0.035" color="{coul}"></a-cone>
            <a-cone position="0 -0.115 0" rotation="180 0 0" radius-bottom="0.017" radius-top="0" height="0.035" color="{coul}"></a-cone>
            <a-box id="lent-{k}" width="0.006" height="0.006" depth="0.25" color="#dfe8f0"></a-box>
          </a-entity>'''
    else: axe='<a-box width="0.012" height="0.27" depth="0.01" color="#ffffff"></a-box>'
    pm=''.join(f'          <a-entity id="pm-{k}-{i}" bouton-vr="texte: {t}; largeur: 0.085; hauteur: 0.075; delai: 120" position="{px} 0 0"></a-entity>\n' for i,(t,px) in enumerate([('−10',-.135),('−1',-.045),('+1',.045),('+10',.135)]))
    rt='' if k=='A' else f'          <a-entity id="rt-{k}" bouton-vr="texte: Retirer; largeur: 0.355; hauteur: 0.065; couleur: #b04a5a" position="0 -0.08 0"></a-entity>\n'
    return f'''    <a-entity id="w-{k}"{'' if k=='P' else ' visible="false"'}>
      <a-entity id="s-{k}" position="{x} 0.9 0" prenable="mode: glisse; axe: 1 0 0; min: -0.13; max: 0.13; rayon: 0.13">
        <a-box width="0.12" height="0.06" depth="0.16" color="{coul}"></a-box>
        <a-cylinder position="0 0.07 0" radius="0.015" height="0.12" color="#90a0b0"></a-cylinder>
        <a-entity graduation position="0 0.3 0"></a-entity>
        <a-entity id="e-{k}" toile-vr="l: 0.27; h: 0.11; res: 1200" position="0 0.575 0" rotation="0 {rot} 0"></a-entity>
        <a-entity position="0 0 0.17" rotation="-50 {rot} 0">
{pm}{rt}        </a-entity>
        <a-entity id="m-{k}" position="0 0.3 0" prenable="mode: rotation; axe: 1 0 0; pas: 1">
          <a-torus rotation="0 90 0" radius="0.15" radius-tubular="0.018" segments-tubular="40" color="{coul}"></a-torus>
          <a-cylinder rotation="0 0 90" radius="0.14" height="0.006" color="#6a7a8a" material="transparent: true; opacity: 0.3; depthWrite: false"></a-cylinder>
          {axe}
        </a-entity>
      </a-entity>
    </a-entity>
'''
def b(id,t,x,y,l,c=None,h=0.13):
    return f'''    <a-entity id="{id}" bouton-vr="texte: {t}; largeur: {l}; hauteur: {h}{'; couleur: '+c if c else ''}" position="{x} {y} 0"></a-entity>\n'''
gris='#4a5a6c'
sc='''  <!-- ===== ECRAN GAUCHE : consignes et choix de l'étape ===== -->
  <a-entity position="-1.65 0 -1.55" rotation="0 35 0">
    <a-entity id="t-consignes" toile-vr="l: 1.9; h: 1.25" position="0 2.5 0"></a-entity>
'''
sc+=b('btn-recommencer','Recommencer l’étape',-0.5,1.78,.9,'#b04a5a')+b('btn-champ','Champ E : oui',0.5,1.78,.9)
sc+='''    <!-- Mention d'auteur : dans la scène, pour être visible aussi dans le casque -->
    <a-entity id="mention" texte-vr="value: Palmino F. · IUT NFC Dpt Mesures Physiques; width: 1.9; height: 0.09; taille: 0.056; color: #a9b8c8" position="0 1.65 0"></a-entity>
  </a-entity>

  <!-- ===== ECRAN CENTRAL : graphe, relevé, éléments du jeu ===== -->
  <a-entity position="0.3 0 -2.08">
    <a-entity id="t-graphe" toile-vr="l: 2.2; h: 1.2" position="0 2.88 0"></a-entity>
    <a-entity texte-vr="value: PARTIES DU TP; width: 2.2; height: 0.1; taille: 0.065; color: #ffe14a; fond: #102030" position="0 2.2 0"></a-entity>
'''
for i,(x,y) in enumerate([(-.8325,2.06),(-.2775,2.06),(.2775,2.06),(.8325,2.06),(-.8325,1.89),(-.2775,1.89),(.2775,1.89)]): sc+=b(f'nav-{i}','-',x,y,.54,h=.145)
sc+=b('btn-partie','Partie suivante ▶',.8325,1.89,.54,'#c0681f',h=.145)
sc+=b('btn-relever','Relever le point',-.74,1.7,.72,'#23804a')+b('btn-effacer','Effacer',0,1.7,.72,'#b04a5a')+b('btn-courbe','Courbe : non',.74,1.7,.72,gris)
sc+='    <a-entity id="g-pose">\n'+b('pose-P','Poser polariseur',-.74,1.55,.72)+b('pose-L2','Poser lame λ/2',0,1.55,.72)+b('pose-L4','Poser lame λ/4',.74,1.55,.72)+'    </a-entity>\n'
sc+='''  </a-entity>

  <!-- ===== ECRAN DROIT : états de polarisation, question, réponses ===== -->
  <a-entity position="2.25 0 -1.55" rotation="0 -35 0">
    <a-entity id="t-etats" toile-vr="l: 1.9; h: 0.55" position="0 2.85 0"></a-entity>
    <a-entity id="t-question" toile-vr="l: 1.9; h: 0.5" position="0 2.3 0"></a-entity>
    <a-entity id="g-quiz">
'''
sc+=b('rep-0','A',0,1.96,1.4)+b('rep-1','B',0,1.81,1.4)+b('rep-2','C',0,1.66,1.4)+b('btn-laser','Tirer un nouveau laser',0,1.51,1.4,'#23804a')
sc+='    </a-entity>\n    <a-entity id="g-bilan" visible="false">\n'+b('btn-nouveau','Nouvel étudiant',0,1.9,1.4,gris)+'    </a-entity>\n    <a-entity id="g-jeu">\n'
for id,t,x,y,l in [('rect','Rectiligne',-.64,1.98,.6),('circ','Circulaire',0,1.98,.6),('ell','Elliptique',.64,1.98,.6),('part','Partiellement polarisée',-.4,1.85,1.08),('nat','Non polarisée',.555,1.85,.77)]:
    sc+=b('type-'+id,t,x,y,l,h=.11)
sc+='    <a-entity id="g-angle">\n'
for i,(t,x) in enumerate([('−10°',-.8),('−1°',-.52),('+1°',.52),('+10°',.8)]): sc+=b(f'ang-{i}',t,x,1.72,.25,h=.11)
sc+='''    <a-entity id="v-angle" texte-vr="value: Angle : 0°; width: 0.72; height: 0.11; taille: 0.06; fond: #102030" position="0 1.72 0"></a-entity>
    </a-entity>
    <a-entity id="g-sens">\n'''+b('sens-g','Gauche ↺',-.35,1.59,.66,h=.11)+b('sens-d','Droite ↻',.35,1.59,.66,h=.11)+'    </a-entity>\n'
sc+=b('btn-valider','Valider',-.52,1.46,.8,'#c0681f',h=.11)+b('btn-suivante','Lumière suivante',-.52,1.46,.8,'#23804a',h=.11)+b('btn-niveau','Niveau 1 (changer)',.27,1.46,.7,gris,h=.11)+b('btn-aide','Aide',.8,1.46,.3,gris,h=.11)
sc+='''    </a-entity>
  </a-entity>

  <!-- ===== BANC OPTIQUE : l'axe optique est l'axe x du banc, à 1,2 m de haut ===== -->
  <a-entity id="banc" tp-polarisation>
    <a-box position="0 0.82 0" width="2.6" height="0.05" depth="0.5" color="#3a4a5a"></a-box>
    <a-box position="0 0.86 0" width="2.4" height="0.03" depth="0.08" color="#90a0b0"></a-box>
    <a-box position="-1.2 0.4 0" width="0.06" height="0.8" depth="0.4" color="#3a4a5a"></a-box>
    <a-box position="1.2 0.4 0" width="0.06" height="0.8" depth="0.4" color="#3a4a5a"></a-box>

    <!-- Laser vert, puis détecteur et son afficheur -->
    <a-cylinder position="-1.13 1.2 0" rotation="0 0 90" radius="0.06" height="0.24" color="#2a3036"></a-cylinder>
    <a-cylinder position="-1.0 1.2 0" rotation="0 0 90" radius="0.022" height="0.03" color="#4dff5a" material="shader: flat"></a-cylinder>
    <a-cylinder position="-1.13 1.0 0" radius="0.015" height="0.3" color="#90a0b0"></a-cylinder>
    <a-cylinder position="1.11 1.2 0" rotation="0 0 90" radius="0.07" height="0.12" color="#20262c"></a-cylinder>
    <a-cylinder position="1.11 1.0 0" radius="0.015" height="0.3" color="#90a0b0"></a-cylinder>
    <a-entity id="t-detecteur" toile-vr="l: 0.44; h: 0.2; res: 1100" position="1.2 1.375 0"></a-entity>

    <!-- Faisceau : un cylindre par tronçon, étiré par le script -->
'''
for i in range(4): sc+=f'    <a-cylinder id="faisceau-{i}" position="0 1.2 0" rotation="0 0 90" radius="0.006" height="1" material="shader: flat; color: #4dff5a; transparent: true; depthWrite: false"></a-cylinder>\n'
sc+='    <a-entity id="champ" position="0 1.2 0" champ-e></a-entity>\n\n    <!-- Pied = glisse, monture = rotation. Trait blanc : axe de transmission. Trait à deux pointes : axe rapide -->\n'
sc+=mont('P',-0.65,'#5cc8ff',54,0)+mont('L2',-0.15,'#c78bff',44,1)+mont('L4',-0.15,'#ffd24a',44,1)+mont('A',0.3,'#ff8a5c',30,0)+etagere()
sc+='  </a-entity>\n\n'
aide=T[j:k]
a='<b>R</b> maintenu'; assert a in aide
aide=aide.replace(a,'<b>Molette</b> sur une monture = tourner de 1° (10° avec <b>Maj</b>)<br>\n<b>E</b> = relever le point\u00a0; '+a).replace('<b>Molette</b> = éloigner / rapprocher un objet libre<br>\n','').replace('<b>Maj + souris</b> en tenant = pivoter un objet libre<br>\n','')
open('tp-polarisation-vr.html','w',encoding='utf-8').write(head+open('partie2.js',encoding='utf-8').read()+'\n'+aide+sc+T[r:].replace('<a-entity id="rig" position="0 0 1.6"','<a-entity id="rig" position="0.9 0 1.4" rotation="0 10 0"'))
