// Upsert on a standard field that is not an indexed external id (Account.Site) is refused when the script compiles.
Database.upsert(new List<Account>{ new Account(Name = 'Uid Site') }, Account.Site, false);
