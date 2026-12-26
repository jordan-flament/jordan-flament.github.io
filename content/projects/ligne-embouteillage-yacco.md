---
title: "Convoyage d'une ligne d'embouteillage"
emoji: "🤖"
summary: "Étude et développement du programme automate et de la supervision d'une ligne d'embouteillage de bidons d'huile."
status: "Terminé"
accent: "blue"
order: 1
cover: "/images/LigneYacco.png"
objective: "Assurer la gestion globale du convoyage entre les différentes machines de la ligne et piloter les échanges d'informations entre l'automate central et les équipements."
duration: "6 Jours"
tags:
  - "Siemens S7-1200"
  - "IHM Unified"
  - "Profinet"
  - "ATV-320"
timeline:
  - "1 jour : Analyse fonctionnelle"
  - "3 jours : Développement (Prog & IHM)"
  - "1 jour : Essais en atelier"
  - "1 jour : Mise en service chez le client"
hardware:
  - "Automate Siemens S7-1200"
  - "Écran IHM Unified Siemens"
  - "3x Variateurs Schneider ATV-320"
  - "Réseau industriel Profinet"
gallery:
  - image: "/images/yacco/armoire.jpg"
    caption: "L'armoire électrique"
  - image: "/images/yacco/ihm.jpg"
    caption: "Interface Homme-Machine (IHM)"
---

## ⚙️ Le processus de production

Pour bien comprendre le rôle des convoyeurs, voici le parcours précis d'un bidon d'huile tout au long de cette ligne :

1. **💧 Le remplissage :** Le cycle débute par la remplisseuse, qui dose et injecte l'huile dans les bidons vides en entrée de ligne.
2. **🔥 Le thermoscellage :** Les bidons passent ensuite dans une thermoscelleuse. Cette machine chauffe et dépose une opercule pour garantir la parfaite étanchéité du produit.
3. **🏷️ L'étiquetage :** Arrivée dans l'étiqueteuse, où l'habillage visuel du bidon et les codes-barres de traçabilité sont appliqués.
4. **📦 L'encaissage :** Enfin, la ligne s'achève par une encaisseuse qui regroupe et range proprement les bidons dans des cartons, prêts pour la zone de stockage.

![Aperçu 3D de la ligne complète](/images/LigneYacco.png)

## 🛡️ Sécurité, Diagnostic & Supervision

Sur ce projet, nous gérons tous les aléas possibles (défaut moteur, bourrages suite à l'arrêt d'une machine, etc.). Pour dépanner au plus vite, chaque anomalie remonte sous forme d'alarme sur l'IHM, permettant un **diagnostic immédiat**.

La ligne est entièrement configurable depuis l'Interface Homme-Machine :

- Aide à la mise en service
- Changement de modes (Manuel / Automatique)
- Réglage de la vitesse des convoyeurs
- Acquittement et diagnostic matériel
- Visualisation du process en temps réel
