class Sb_Dom {
    public String which;
    public Sb_Dom(List<Object> objects) { which = 'object'; }
    public Sb_Dom(List<SObject> records) { which = 'sobject'; }
    public Sb_Dom(List<SObject> records, Schema.SObjectType t) { which = 'sobject+type'; }
}
System.debug(new Sb_Dom(new List<Account>{ new Account(Name = 'a') }).which);
System.debug(new Sb_Dom(new List<SObject>()).which);
System.debug(new Sb_Dom(new List<Account>(), Account.SObjectType).which);
System.debug(new Sb_Dom(new List<String>{ 'x' }).which);
