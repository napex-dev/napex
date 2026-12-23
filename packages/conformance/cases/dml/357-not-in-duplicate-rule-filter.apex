// NOT in a duplicate rule's filter logic. Lead.Sb_FiltNot_Lead: 1 AND NOT 2 over Company startsWith sbn- and LeadSource equals Web; matches Fax.
List<String> out = new List<String>();
insert new Lead(LastName = 'n0', Company = 'sbn-0', Fax = 'N1');
void attempt(String label, Lead l) {
    Database.SaveResult r = Database.insert(l, false);
    out.add(label + ' ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
}
attempt('1 source blank', new Lead(LastName = 'n1', Company = 'sbn-1', Fax = 'N1'));
attempt('2 source other', new Lead(LastName = 'n2', Company = 'sbn-2', Fax = 'N1', LeadSource = 'Phone Inquiry'));
attempt('3 source Web', new Lead(LastName = 'n3', Company = 'sbn-3', Fax = 'N1', LeadSource = 'Web'));
attempt('4 company not met', new Lead(LastName = 'n4', Company = 'other', Fax = 'N1'));
for (String s : out) System.debug(s);
