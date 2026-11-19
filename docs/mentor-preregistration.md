# Préinscription Mentor

Entrée : « Devenir mentor » → « Remplir le formulaire » → /fr/preinscription/mentor ou /en/preinscription/mentor. La page est exclue de l’indexation.

## Enregistrement

POST /api/preinscriptions/mentor valide tous les champs, un à trois domaines, les langues, les précisions « Autre », les limites de taille, la majorité et le consentement. Le profil, la langue et les accords horodatés/versionnés sont enregistrés dans mentor_preregistrations. Aucun compte ni candidature validée ne sont créés. Aucun email automatique n’est envoyé à cette étape.

La confirmation suit uniquement une sauvegarde réussie. Une erreur conserve les champs saisis. Une clé d’idempotence empêche les doublons lors d’une nouvelle tentative du même envoi. Une adresse non authentifiée ne permet jamais de remplacer un profil existant : les emails ne sont pas uniques. Aucun endpoint public ne donne accès aux réponses.

Protection : origine autorisée selon APP_URL, JSON limité à 32 Kio même sans Content-Length, validation explicite des champs, cinq nouveaux envois par adresse sur quinze minutes, erreurs sans détails internes. Les réponses sont privées et non mises en cache. La clé de limitation est un SHA-256 de l’adresse normalisée et du contexte de préinscription. Cette limite par adresse ne remplace pas une éventuelle limitation globale à l’hébergement.

Déploiement : npm run db:deploy puis npm run db:generate.

## Étape 2

Le profil est sauvegardé à l’étape 1 ; l’étape 2 demande un paiement obligatoire de 30 USD pour finaliser la préinscription. Aucun bouton ne permet de finaliser sans payer. Le retour à l’accueil quitte le parcours en conservant un profil non payé. Le paiement est désactivé dans l’attente de son branchement ; aucune transaction Stripe n’est créée.

`paymentStatus` vaut `UNPAID` à l’enregistrement, y compris pour les profils déjà présents lors de la migration. `paidAt` reste nul. Le futur traitement de confirmation du prestataire devra passer le statut à `PAID` et écrire la date de confirmation ensemble. Une contrainte SQL impose cette cohérence. Aucun champ envoyé par le navigateur ne permet de déclarer un paiement ; un nouvel essai d’envoi ne modifie pas un statut existant. L’index `(paymentStatus, createdAt)` permet de filtrer et trier les profils payés/non payés. L’enregistrement ne constitue ni une finalisation avec paiement ni une validation de candidature.

L’écran de paiement est transitoire dans la page ; le profil et son statut persistent après fermeture ou actualisation. La reprise de paiement devra être branchée avec le prestataire lors de la prochaine étape.

Les inscriptions de comptes Mentor et Mentee restent fermées avec HTTP 403 selon les réglages existants. La FAQ reste confiée au collaborateur.
