// Which errors an insert reports when its rows are refused at different stages: an Id on an insert, a missing required field, a malformed email address (trigger Dml_MailTrg shows which rows reach the triggers).
void all(String label, List<SObject> rows) {
    try {
        insert rows;
        System.debug(label + ' saved');
    } catch (DmlException e) {
        List<String> out = new List<String>();
        for (Integer i = 0; i < e.getNumDml(); i++) out.add(e.getDmlIndex(i) + ' ' + e.getDmlType(i));
        System.debug(label + ' ' + String.join(out, ' ; '));
        System.debug(e.getMessage().replaceAll('003[0-9A-Za-z]{15}', '<id>'));
    }
}
void partial(String label, List<SObject> rows) {
    for (Database.SaveResult r : Database.insert(rows, false)) {
        System.debug(label + ' ' + (r.isSuccess() ? 'ok' : r.getErrors().size() + ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getFields()));
    }
}
Id other = '003000000000001AAA';
all('missing, id', new List<Contact>{ new Contact(FirstName = 'Sbmail a'), new Contact(Id = other, LastName = 'Sbmail b') });
all('id, missing', new List<Contact>{ new Contact(Id = other, LastName = 'Sbmail c'), new Contact(FirstName = 'Sbmail d') });
all('both in one row', new List<Contact>{ new Contact(Id = other) });
all('both in one row and a good row', new List<Contact>{ new Contact(LastName = 'Sbmail e'), new Contact(Id = other) });
all('good, id', new List<Contact>{ new Contact(LastName = 'Sbmail f'), new Contact(Id = other, LastName = 'Sbmail g') });
all('added by the trigger, id', new List<Contact>{ new Contact(LastName = 'Sbmail error'), new Contact(Id = other, LastName = 'Sbmail h') });
all('email, id', new List<Contact>{ new Contact(LastName = 'Sbmail i', Email = 'a@b'), new Contact(Id = other, LastName = 'Sbmail j') });
all('id, email', new List<Contact>{ new Contact(Id = other, LastName = 'Sbmail k'), new Contact(LastName = 'Sbmail l', Email = 'a@b') });
all('id and email in one row', new List<Contact>{ new Contact(Id = other, LastName = 'Sbmail m', Email = 'a@b') });
all('missing, email', new List<Contact>{ new Contact(FirstName = 'Sbmail n'), new Contact(LastName = 'Sbmail o', Email = 'a@b') });
all('too long, id', new List<Contact>{ new Contact(LastName = 'Sbmail p', Title = 'x'.repeat(200)), new Contact(Id = other, LastName = 'Sbmail q') });
partial('partial', new List<Contact>{ new Contact(FirstName = 'Sbmail r'), new Contact(Id = other, LastName = 'Sbmail s'), new Contact(LastName = 'Sbmail t'), new Contact(LastName = 'Sbmail u', Email = 'a@b') });
