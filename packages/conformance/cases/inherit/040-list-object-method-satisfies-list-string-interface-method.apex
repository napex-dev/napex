interface Sb_ListIface {
    String l(List<String> v);
}
class Sb_ListObjectImpl implements Sb_ListIface {
    public String l(List<Object> v) { return 'object'; }
}
System.debug(new Sb_ListObjectImpl().l(new List<String>()));
