U BARISTU — La bergerie corse

VISITER LA BERGERIE
Ouvre index.html dans un navigateur compatible WebGL 2. Les textures et le moteur
Three.js sont inclus dans le dossier. Pour les commandes vocales, privilégie
Chrome et le serveur local décrit plus bas.

• Marche avec ZQSD ou WASD. Maintiens Maj pour accélérer. Les quatre flèches
  orientent la tête vers la gauche, la droite, le haut et le bas. R redresse
  le regard. Tu peux aussi faire glisser la vue avec la souris.
• Pour regarder autour de toi sans maintenir de bouton, appuie sur V ou clique
  dans le décor. Échap libère le curseur. L’arrivée devant le distributeur libère
  aussi la souris.
• Sur écran tactile, marche avec le joystick et glisse un doigt ailleurs sur
  l’écran pour tourner la tête.
• Sors par l’arche à gauche du distributeur pour rejoindre les chèvres.
  L’autre arche donne sur la cour. Approche-toi de chaque plante et tourne
  la tête vers elle pour voir son rôle dans les recettes.
• Le bouton « Sortir » permet aussi de suivre un circuit guidé. Après chaque
  arrêt, le bouton propose la prochaine destination. Suis le parcours du pré
  à la serre pédagogique, puis au jardin et à la source. Une touche de marche
  ou une rotation manuelle interrompt le trajet.
• E ou « S’approcher » te conduisent au distributeur depuis la bergerie. Une
  fois dehors, le bouton « U Baristu » permet de revenir. Si tu préfères
  marcher, arrête-toi face au distributeur. Un passage latéral ne déclenche
  pas le dialogue. La présence est virtuelle, sans webcam.
• Face à la machine, choisis une réplique à droite ou écris ta phrase et
  valide avec Entrée ou « Dire ». Ces deux options fonctionnent sans micro.
• Le micro en haut de la visite
  passe au vert dès que Petru t’écoute, même quand il parle. Deux notes
  indiquent qu’il attend ta réponse si tu ne l’as pas déjà interrompu.
• Quitte la conversation avec S, Échap ou « Reculer ». Le micro s’arrête.
  Un départ annule les boissons non payées. Une tasse payée reste disponible.
• L’aide de la visite propose les sous-titres facultatifs, la réinitialisation
  et la console de démonstration. La sourdine active aussi les sous-titres.

COMMANDER AU MICRO
1. Ouvre le dossier dans Visual Studio Code et lance index.html avec Live Server.
   Tu peux aussi exécuter cette commande dans le dossier du projet sur Mac
   ou Linux, puis ouvrir http://127.0.0.1:8000 dans Chrome.
       python3 -m http.server 8000 --bind 127.0.0.1
   Sous Windows, remplace python3 par py. Sur un site distant, utilise HTTPS.
2. Avance face à la machine et arrête-toi un instant. Autorise le micro du
   navigateur à sa première demande. Tu peux parler dès que le micro est vert.
   Si tu gardes le silence, Petru t’interpelle au bout de dix secondes. Il
   te relance une seconde fois, puis repasse en veille sans autre réponse.
   Petru te salue dès que tu t’arrêtes devant lui. Réponds « Aò, j’ai besoin
   d’une boisson ! » pour écouter le jingle et découvrir les trois choix.
   Tu peux couper sa réplique en parlant, y compris pendant le salut ou
   le récapitulatif. Le micro s’arrête si tu t’éloignes ou masques l’onglet.
   L’icône du micro dans la barre de visite coupe ou réactive l’écoute.
3. Dis « Un café long corsé sans lait avec deux sucres » pour passer directement
   au récapitulatif. Petru ne demande que les précisions manquantes. Si tu dis
   « Un café », il propose court, long ou cappuccino. Réponds par exemple
   « Long au lait et sans sucre » pour compléter la commande en une phrase.
   Il accepte une intensité donnée spontanément et conserve le dosage
   habituel si tu ne la précises pas. Selon la recette, tu peux choisir
   le lait et ajouter de zéro à trois sucres.
4. Écoute le récapitulatif. Pour corriger, dis « Finalement un sucre ».
   Pour continuer, dis « Je confirme ». Une fois le prix annoncé, « Je paie »
   déclenche le passage d’une carte virtuelle devant le TPE sans contact.
   « Annule » arrête la commande avant paiement. « Répète » permet de
   réentendre la question.
5. La préparation dure six secondes. Quand Petru annonce que c’est prêt, dis « Je prends
   ma tasse ». Termine avec « Merci » ou demande une autre boisson.
   Pour deux boissons, par exemple « Un café court sans sucre et un thé noir
   au myrte avec un sucre », un seul paiement couvre les deux tasses. Elles
   se remplissent en même temps. Dis « Je prends mes deux tasses » pour les
   retirer ensemble ou « Je prends ma tasse » pour chacune à tour de rôle.

DÉMONSTRATION EN BINÔME
Le logigramme et le script de mise en situation sont dans output/pdf/U-Baristu.pdf.
Ouvre console.html sur le même serveur local. Choisis « Ouvrir la visite en
binôme ». Présente au visiteur seulement la nouvelle fenêtre 3D, par exemple
sur un second écran. Il s’approche du distributeur et parle à voix haute.
La personne en régie transcrit ce qu’elle entend, même si Petru parle, dans
la première fenêtre. Le moteur de dialogue reste le même. Ce mode Magicien
d’Oz n’active pas le micro du visiteur. Ferme la fenêtre 3D pour sortir du mode.
La console 2D propose aussi des essais de présence, de refus de paiement
et de panne. Ces commandes techniques restent réservées à l’opérateur.

LA VOIX
Petru est une voix masculine de synthèse créée pour le projet. L’accent corse
est simulé. La prononciation et l’intonation peuvent varier selon les phrases.
Les répliques de Petru sont fournies en MP3 dans audio/. Elles fonctionnent sans
compte, clé API ni service de synthèse externe. Conserve le dossier audio/
avec le site si tu le déplaces. Les modèles ne sont pas nécessaires à la lecture.

Les nouvelles répliques de l’exercice utilisent la voix Thomas de macOS.
Les fichiers exercice-*.mp3 comprennent aussi le jingle et le bip de validation.
Les enregistrements d’origine ont été réalisés avec MLX Audio et ces deux modèles
téléchargés sur Hugging Face, à partir d’une voix fictive créée par description.
https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit
https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-Base-4bit

Repères pour la prononciation et la mélodie des questions
Ville de Bastia, Lessicu pè a Spassighjata, pages 4 et 5
https://www.bastia.corsica/wp-content/uploads/2022/12/20221128_lessicu-spassighjata-web.pdf
Boula de Mareüil et al., Speech Prosody 2012
https://www.isca-archive.org/speechprosody_2012/boulademareuil12_speechprosody.pdf

FICHIERS ET MODIFICATIONS
index.html et bergerie.css composent la vue 3D. bergerie.js pilote le visiteur,
les contrôles, la détection de proximité et le cadrage.
monde.js rassemble la scène, l’éclairage, les collisions et les objets fixes.
interieur.js modélise la bergerie. vallee.js crée le terrain, la végétation,
la serre et les plantations. chevres.js modélise et anime le troupeau.
deplacement.js calcule les trajets guidés et la zone de détection de la machine.
distributeur.js crée l’armoire, la grille acoustique, le TPE et les deux buses.
assets/ contient les textures, leurs descriptions dans creation.txt, les
copies JPEG intégrées à local.js pour une ouverture directe, et un bundle
Three.js 0.169.0 avec RoundedBoxGeometry et RoomEnvironment sous licence MIT.
Les images de matériau servent à la pierre, au bois et au dallage. L’ancienne
vue bergerie.png n’est plus chargée dans la scène.
console.html et style.css composent la console 2D.
machine.js et machine.css dessinent le distributeur mural dans la page.
Le voyant suit le dialogue. La boisson coule pendant la préparation simulée.
regie.js relie la console à la fenêtre de visite en mode Magicien d’Oz.
engine.js contient les recettes, les prix fictifs et les répliques.
app.js gère le micro, le dialogue, la file de lecture et les événements simulés.
paroles.js contient le vocabulaire français et corse, les variantes de
transcription et l’interprétation du lait, du sucre et des types de boisson.
ecoute.js filtre les échos des extraits de Petru, choisit parmi les transcriptions
du navigateur et lui signale le vocabulaire utile quand il le permet.
voice.js lit les extraits locaux de Petru et le signal sonore.
bar.js génère les sons de la visite en 3D avec Web Audio, sans téléchargement.
La cloche précède le salut. Le moulin, la vapeur, le liquide et la vaisselle
accompagnent la préparation. Chaque morceau de sucre tombe séparément.
Pour deux tasses, écoute à gauche puis à droite. Le bouton du son coupe
aussi l’ambiance du bar.
audio/index.js associe chaque réplique ou segment à un fichier MP3. Les commandes
doubles et les changements d’intensité assemblent plusieurs extraits. En cas
de fichier indisponible, le lecteur réessaie puis signale le défaut et affiche
la réponse. Il n’utilise jamais la synthèse vocale du navigateur.
ecoute-locale.js et capture.js permettent de reconnaître la parole en local
si le service natif manque ou rencontre une panne réseau. Les fichiers Vosk
sont chargés à la demande sur localhost ou HTTPS. Leur origine et leurs licences
figurent dans assets/vosk/. Une ouverture directe en file:// limite ce mode.

VÉRIFICATIONS ET LIMITES
Lance « node --test » dans le dossier pour vérifier les fichiers audio, les
40 recettes avec leurs options de lait et sucre, les 1 600 paires, les prix,
les corrections, le service simulé et les déplacements.
Les essais dans Chrome utilisent un micro simulé. La reconnaissance réelle
dépend du matériel, du bruit et des autorisations. Si le micro capte la voix
de Petru malgré le filtre, baisse le volume ou utilise des écouteurs.
Le navigateur peut utiliser un pack français local déjà installé ou son
propre service en ligne. Dans
ce dernier cas, il peut transmettre l’audio à ce service. Le site n’enregistre
pas le son du visiteur. La console conserve le dialogue en mémoire jusqu’à
la réinitialisation ou au rechargement.

Le prototype accepte une ou deux boissons, avec zéro à trois sucres ajoutés
par tasse. Un café déjà précisé avec son type et son sucre est récapitulé
sans lait par défaut si le client n’a rien indiqué à ce sujet.
Dans la console 2D, la présence et le départ sont simulés par l’opérateur.
Dire « j’ai payé » ne lance pas la préparation. Aucun distributeur ni terminal
bancaire réel n’est connecté.


ÉVOLUTION WEBXR
La visite sur écran couvre le bâtiment et son terrain clôturé. Les montagnes
sont des reliefs lointains hors de la zone de marche. Le sol est à y = 0 et
la hauteur du regard sur écran est de 1,49 m. Une unité représente un mètre.
Les coordonnées de la scène et la caméra sont séparées dans bergerie.js.
Le groupe visitor porte les déplacements. La fonction desktopView applique
uniquement le cadrage sur écran. Le rendu utilise renderer.setAnimationLoop.

Pour la future version casque, il restera à ouvrir une session immersive, à
aligner le sol virtuel avec le sol suivi, à laisser le casque orienter la vue
et à calculer la présence à partir de sa pose. Prévoir la navigation par contrôleurs et
conserver une commande de boisson entièrement vocale. Désactiver le recadrage et les
trajets automatiques sur casque. Les interactions de la page actuelle sont
en HTML et ne constituent pas une interface de réalité virtuelle.
