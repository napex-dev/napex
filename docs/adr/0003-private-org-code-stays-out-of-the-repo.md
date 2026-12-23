# A private org's code never enters the repository

Napex may be tried on code from a private org. That code is read from its own folder, and what comes of such a run stays in `private/`, which is gitignored. No class, name, figure or fake specific to that org is copied into the repository. This keeps the repository publishable without a cleanup pass.
