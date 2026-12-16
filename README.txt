U BARISTU — La bergerie corse

VISITER LA BERGERIE
Ouvre index.html dans un navigateur compatible WebGL 2. Les textures et le moteur
Three.js sont inclus dans le dossier. Pour les commandes vocales, privilégie
Chrome et le serveur local décrit plus bas.

• Marche avec ZQSD ou WASD. Maintiens Maj pour accélérer. Les quatre flèches
  orientent la tête vers la gauche, la droite, le haut et le bas. R redresse
  le regard. Tu peux aussi faire glisser la vue avec la souris.
• Pour regarder autour de toi sans maintenir de bouton, appuie sur V ou clique
  dans le décor. Échap libère le curseur. L’interaction avec le distributeur
  libère aussi la souris pour choisir une boisson.
• Sur écran tactile, marche avec le joystick et glisse un doigt ailleurs sur
  l’écran pour tourner la tête.
• Sors par l’arche à gauche du distributeur pour rejoindre les chèvres.
  L’autre arche donne sur la cour. Approche-toi de chaque plante et tourne
  la tête vers elle pour voir son rôle dans les recettes.
• Le bouton « Sortir » permet aussi de suivre un circuit guidé. Après chaque
  arrêt, le bouton propose la prochaine destination. Suis le parcours du pré
  à la serre pédagogique, puis au jardin et à la source. Une touche de marche
  ou une rotation manuelle interrompt le trajet.
• E ou « Commander » te conduisent au distributeur depuis la bergerie. Une
  fois dehors, le bouton « U Baristu » permet de revenir. Si tu préfères
  marcher, place-toi tout près, face au distributeur. Petru te salue lorsque
  tu approches. La présence est virtuelle, sans webcam.
• Touche une recette sur l’écran du distributeur ou utilise les choix du
  dialogue, le clavier ou le micro. Essaie « Un café long sans sucre ».
  Confirme puis touche le lecteur sans contact ou le bouton de paiement simulé.
  La préparation dure six secondes. Sa progression s’affiche sur la machine.
• Touche le gobelet ou choisis « Prendre la tasse ». Pour deux boissons, place
  le deuxième gobelet avec le bouton prévu. Un seul paiement couvre les deux.
• Depuis le dialogue, Échap ou « Reculer » ramène au point de départ. Le
  départ annule les choix non payés. Une boisson déjà payée reste disponible.
• Le bouton ? donne accès à l’aide, aux voix, à la réinitialisation et à la
  console 2D d’origine (console.html). Celle-ci conserve les essais de panne
  et de paiement refusé.

COMMANDER AU MICRO
1. Ouvre le dossier dans Visual Studio Code et lance index.html avec Live Server.
   Tu peux aussi exécuter cette commande dans le dossier du projet sur Mac
   ou Linux, puis ouvrir http://127.0.0.1:8000 dans Chrome.
       python3 -m http.server 8000 --bind 127.0.0.1
   Sous Windows, remplace python3 par py.
2. Approche-toi de la machine, clique sur le micro et autorise Chrome à utiliser le micro.
   Attends « À ton écoute » avant de parler. Le micro est suspendu pendant
   chaque réponse de Petru. La transcription affichée pendant que tu parles
   est provisoire. Seule la phrase finale est interprétée.
3. Essaie « Aò, j’ai besoin d’une boisson » puis « Un café, court, sans sucre ».
   Petru récapitule directement les choix compris. Tu peux demander deux
   boissons ensemble, par exemple « Un café long sans lait avec deux sucres
   et un thé noir au myrte sans sucre ».

LA VOIX
Petru est une voix masculine de synthèse créée pour le projet. L’accent corse
est simulé. La prononciation et l’intonation peuvent varier selon les phrases.
Les répliques de Petru sont fournies en MP3 dans audio/. Elles fonctionnent sans
compte, clé API ni service de synthèse externe. Conserve le dossier audio/
avec le site si tu le déplaces. Les modèles ne sont pas nécessaires à la lecture.

La synthèse a été réalisée localement avec MLX Audio et ces deux modèles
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
deplacement.js calcule les trajets guidés en tenant compte des obstacles fixes.
distributeur.js crée l’armoire sur pied, la sélection tactile et le service.
assets/ contient les textures, leurs descriptions dans creation.txt, les
copies JPEG intégrées à local.js pour une ouverture directe, et un bundle
Three.js 0.169.0 avec RoundedBoxGeometry et RoomEnvironment sous licence MIT.
Les images de matériau servent à la pierre, au bois et au dallage. L’ancienne
vue bergerie.png n’est plus chargée dans la scène.
console.html et style.css composent la console 2D.
machine.js et machine.css dessinent le distributeur mural dans la page.
Le voyant suit le dialogue, le lecteur s’illumine au paiement et le café
coule dans la tasse pendant la préparation simulée.
engine.js contient les recettes, les prix fictifs et les répliques.
app.js gère le micro, le dialogue, la file de lecture et les événements simulés.
paroles.js contient le vocabulaire français et corse, les variantes de
transcription et l’interprétation du lait, du sucre et des types de boisson.
ecoute.js utilise le contexte pour choisir parmi les transcriptions proposées
par le navigateur et lui signale le vocabulaire utile quand il le permet.
voice.js gère la diffusion des MP3 et les voix du navigateur.
audio/index.js associe chaque réponse écrite au nom du MP3 sans son extension.
Pour remplacer une réplique, modifie le texte dans le moteur et dans l’index,
puis remplace son MP3. Si le texte ne correspond plus ou que le fichier manque,
le site signale le passage à la voix française du navigateur quand elle existe.

VÉRIFICATIONS ET LIMITES
Lance « node --test » dans le dossier pour vérifier les fichiers audio, les
40 récapitulatifs possibles, les prix et les parcours des huit recettes.
Le test de la reconnaissance dans Chrome utilise un micro simulé. Vérifie le
micro réel, les haut-parleurs et le bruit ambiant sur le poste de démonstration.
La reconnaissance utilise le français hors ligne si Chrome l’a déjà installé.
Sinon, elle peut envoyer le son à son service en ligne. Le site ne conserve
aucun enregistrement du micro. L’historique
du dialogue reste dans la page jusqu’à la réinitialisation ou au rechargement.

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
et à calculer la présence à partir de sa pose. Prévoir des contrôleurs et des
commandes de boisson intégrées à la scène. Désactiver le recadrage et les
trajets automatiques sur casque. Les interactions de la page actuelle sont
en HTML et ne constituent pas une interface de réalité virtuelle.
