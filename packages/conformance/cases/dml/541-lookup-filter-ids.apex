// Lookup filters that compare Ids: a field of the picked record with one of the saving record (and the other way round), two fields of the saving
// record, through a relationship of the picked record, and startsWith. Each null on either side. Which rows save, and what the others are told.
Sb_Nest__c a = new Sb_Nest__c(Name = 'sift');
insert a;
Sb_Nest__c b = new Sb_Nest__c(Name = 'sift', Peer__c = a.Id);
insert b;
Sb_Nest__c c = new Sb_Nest__c(Name = 'sift', Peer__c = b.Id);
insert c;

List<Sb_Sift__c> first = new List<Sb_Sift__c>{
    new Sb_Sift__c(Name = 'tied equal', Tied__c = b.Id, Other__c = a.Id),
    new Sb_Sift__c(Name = 'tied differs', Tied__c = b.Id, Other__c = c.Id),
    new Sb_Sift__c(Name = 'tied source null', Tied__c = b.Id),
    new Sb_Sift__c(Name = 'tied both null', Tied__c = a.Id),
    new Sb_Sift__c(Name = 'tied target null', Tied__c = a.Id, Other__c = b.Id),
    new Sb_Sift__c(Name = 'selfed both null', Selfed__c = a.Id),
    new Sb_Sift__c(Name = 'selfed target set', Selfed__c = b.Id),
    new Sb_Sift__c(Name = 'rev equal', Rev__c = b.Id, Other__c = a.Id),
    new Sb_Sift__c(Name = 'rev source null', Rev__c = b.Id),
    new Sb_Sift__c(Name = 'rev both null', Rev__c = a.Id),
    new Sb_Sift__c(Name = 'rev target null', Rev__c = a.Id, Other__c = b.Id),
    new Sb_Sift__c(Name = 'pair equal', Pair__c = a.Id, Other__c = a.Id, Also__c = a.Id),
    new Sb_Sift__c(Name = 'pair differs', Pair__c = a.Id, Other__c = a.Id, Also__c = b.Id),
    new Sb_Sift__c(Name = 'pair both null', Pair__c = a.Id),
    new Sb_Sift__c(Name = 'pair one null', Pair__c = a.Id, Other__c = a.Id),
    new Sb_Sift__c(Name = 'deepid equal', Deepid__c = b.Id, Other__c = a.Id),
    new Sb_Sift__c(Name = 'deepid both null', Deepid__c = a.Id),
    new Sb_Sift__c(Name = 'deepid target null', Deepid__c = a.Id, Other__c = a.Id)
};
List<Database.SaveResult> results = Database.insert(first, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(first[i].Name + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}

List<Sb_Sift2__c> second = new List<Sb_Sift2__c>{
    new Sb_Sift2__c(Name = 'through equal', Through__c = c.Id, Other__c = a.Id),
    new Sb_Sift2__c(Name = 'through differs', Through__c = c.Id, Other__c = b.Id),
    new Sb_Sift2__c(Name = 'through field null', Through__c = b.Id),
    new Sb_Sift2__c(Name = 'through relationship null', Through__c = a.Id),
    new Sb_Sift2__c(Name = 'starts equal', Starts__c = c.Id, Other__c = a.Id),
    new Sb_Sift2__c(Name = 'starts differs', Starts__c = c.Id, Other__c = b.Id),
    new Sb_Sift2__c(Name = 'starts source null', Starts__c = c.Id),
    new Sb_Sift2__c(Name = 'starts target null', Starts__c = b.Id, Other__c = a.Id),
    new Sb_Sift2__c(Name = 'starts both null', Starts__c = b.Id),
    new Sb_Sift2__c(Name = 'rooted equal', Rooted__c = c.Id, Other__c = a.Id),
    new Sb_Sift2__c(Name = 'rooted source null', Rooted__c = c.Id),
    new Sb_Sift2__c(Name = 'rooted target null', Rooted__c = b.Id, Other__c = a.Id),
    new Sb_Sift2__c(Name = 'rooted both null', Rooted__c = b.Id)
};
results = Database.insert(second, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(second[i].Name + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}

List<Sb_Sift4__c> exact = new List<Sb_Sift4__c>{
    new Sb_Sift4__c(Name = 'exact equal', Exact__c = a.Id, Also__c = a.Id),
    new Sb_Sift4__c(Name = 'exact differs', Exact__c = a.Id, Also__c = b.Id),
    new Sb_Sift4__c(Name = 'exact source null', Exact__c = a.Id)
};
results = Database.insert(exact, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(exact[i].Name + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}
