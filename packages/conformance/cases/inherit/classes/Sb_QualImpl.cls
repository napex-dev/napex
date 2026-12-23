public class Sb_QualImpl implements Sb_QualIface {
    public String a(SObjectType t) { return 'a:' + t; }
    public String b(Type t) { return 'b:' + t.getName(); }
}
