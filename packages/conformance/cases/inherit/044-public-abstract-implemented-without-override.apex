class Sb_AbsPublicChild extends Sb_AbsPublic {
    public List<Schema.SObjectField> f() { return new List<Schema.SObjectField>(); }
}
System.debug(new Sb_AbsPublicChild().f());
