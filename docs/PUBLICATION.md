# Publication de PolitiFacts

Le collecteur conserve des liens bruts dans data/watch-inbox.json. Leur présence ne prouve ni l’identité d’un orateur ni le contenu de son intervention. Le protocole de vérification reste applicable à chaque étape.

## Attribution

Lire docs/PROTOCOLE_VERIFICATION.md, scripts/validate-claims.mjs et scripts/publish.mjs. Envoyer un petit lot JSON par document dans data/incoming/AAAA-MM-JJ-personne-sujet.json sur main. Utiliser un nom inédit. Après traitement, le fichier disparaît du dossier, son historique reste dans Git. Ne déposer dans le dépôt public que des attributions déjà documentées. Une piste incertaine reste dans data/collection-queue.json, sans propos litigieux.

Un lot contient une liste additions ou reviews. Chaque élément de additions reprend les champs de la fiche dec26-macron-budget (transcription officielle) ou dec26-batho-kine-apl (texte signé) dans data/claims.json. Inclure id stable en minuscules sans espaces, personId, date, publicationDate, declarationDate, theme, claim, context, source, status fixé à attente et sourceAudit complet conforme au protocole. Utiliser null pour une date de déclaration inconnue. Pour un texte écrit dont seule la date de publication est établie, utiliser cette date dans date et rendre cette limite visible dans context. Ne jamais inventer la date d’un discours. Utiliser rawQuote uniquement pour une citation directe contrôlée. Dans sourceAudit, conserver un court sourceExcerpt exact, préciser la méthode, fixer wordingDisputed et independentEvidenceVerified à false, conflictingSources à une liste vide seulement en l’absence de conflit. Les identifiants doivent être distincts et les nouvelles affirmations ne doivent pas paraphraser des fiches existantes de la même intervention.

## Vérification séparée

Dans reviews, chaque objet reprend id, claim et source à l’identique pour une fiche en attente déjà auditée. Ajouter status (confirme, nuance, contredit ou indetermine), explanation avec organisme, date, périmètre et raisonnement, evidenceLinks (liste de liens HTTPS consultés), checkedAt au format AAAA-MM-JJ, method (au moins 40 caractères), independentEvidenceVerified à true uniquement si un document indépendant a effectivement été contrôlé. Si aucune référence ne permet un examen, laisser la fiche en attente. Les fiches historiques sans sourceAudit nécessitent une reprise documentée de l’attribution avant tout changement. Ne jamais toucher à la liste historique pour les exempter.

## Contrôles et reprise

Le traitement démarre au dépôt sur main. Deux reprises sont prévues à 20 h 17 et 21 h 17 UTC. Le second passage compte les créations du jour de Paris indépendamment des révisions. Une journée vide, une collecte trop ancienne ou des lots restants font échouer le contrôle avec un diagnostic dans GitHub Actions. Un échec de lot laisse son fichier en place et permet aux autres lots conformes de passer. Corriger le lot refusé directement ou relancer le traitement manuellement dans Actions. Une nouvelle tentative avec le même identifiant et la même proposition ne republie pas la fiche.

Les commandes node scripts/test-publish.mjs et node scripts/validate-claims.mjs permettent de contrôler le traitement. La commande node scripts/publish.mjs applique les lots localement. Vérifier ensuite les identifiants dans data/claims.json et le tableau SEED de index.html, puis le déploiement Pages séparément. La validation technique ne juge ni le sens ni l’indépendance des sources.

## Partis et mouvements

Le champ party de data/people.json alimente la rubrique Partis. Utiliser exactement le même libellé pour une formation. Les responsables autres que les candidats ont candidacy égal à responsable. Le type collectif désigne une structure signataire nommée, par exemple un mouvement, un groupe parlementaire ou une fédération régionale. Le champ personId des fiches désigne l’identifiant de cet auteur. Utiliser un profil distinct pour chaque structure, documenter son rôle et sa source et ne jamais reporter sa déclaration sur un candidat. Si le texte est signé par une personne identifiée, la fiche reste à son nom, même sur le site d’un autre responsable. Éviter les doublons en cas de republication. Les fonctions institutionnelles, les anciennes étiquettes et les rattachements inconnus restent hors des regroupements. Toute modification du registre exige la synchronisation du tableau PEOPLE et la validation. Tester les filtres avec node scripts/test-parties.mjs.
