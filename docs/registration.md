# Fermeture des inscriptions publiques

Les formulaires utilisent des Server Actions Next.js, pas une API REST d’inscription séparée. Les deux inscriptions publiques sont fermées par défaut. Les invitations, la connexion et la récupération de mot de passe des comptes existants restent disponibles.

- `FOUNDER_REGISTRATION_ENABLED=true` ouvre l’inscription Mentee.
- `MENTOR_REGISTRATION_ENABLED=true` ouvre l’inscription Mentor.

Les valeurs sont lues à l’exécution. Après un changement de configuration, redémarrer le serveur ; aucun nouveau build n’est nécessaire.

Les cartes fermées ouvrent un message de disponibilité. Les pages d’inscription fermées présentent « Bientôt disponible » sans formulaire. Les POST vers les URL d’inscription sont arrêtés par le proxy avec HTTP 403, sans session ni écriture en base. Une invocation directe de la Server Action est interrompue par `forbidden()` avant l’accès au service. Le service vérifie aussi les deux réglages avant validation des données, traitement de photo ou création de compte.

La FAQ reste sous la responsabilité du collaborateur et n’est pas modifiée ; sa mention des candidatures mentors ouvertes doit être mise à jour par lui.

## Préinscription distincte

Le bouton Mentor fermé présente désormais une vitrine de préinscription et dirige vers la page locale `/preinscription/mentor`. Cette page ne soumet et n’enregistre rien pour le moment. Elle ne rouvre pas la création de compte. Voir [le périmètre et les champs retenus](mentor-preregistration.md).
