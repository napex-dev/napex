interface Sb_ObjIface {
    String o(String v);
}
class Sb_ObjImpl implements Sb_ObjIface {
    public String o(Object v) { return 'object'; }
}
System.debug(new Sb_ObjImpl().o('x'));
