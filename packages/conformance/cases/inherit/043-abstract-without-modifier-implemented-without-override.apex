class Sb_AbsNoneChild extends Sb_AbsNoneOnly {
    public List<Schema.SObjectField> f() { return new List<Schema.SObjectField>(); }
}
System.debug(new Sb_AbsNoneChild().f());
