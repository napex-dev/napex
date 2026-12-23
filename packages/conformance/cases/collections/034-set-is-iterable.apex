public class SetFmt {
    public String join(Iterable<Object> items) {
        String out = '';
        for (Object o : items) { out += o; }
        return out;
    }
    public String pick(Iterable<Object> items) { return 'i:' + join(items); }
}
SetFmt f = new SetFmt();
Set<String> s = new Set<String>{ 'a' };
System.debug(f.join(s));
System.debug(f.pick(s));
Set<Id> ids = new Set<Id>{ '001000000000001' };
System.debug(f.pick(ids));
Iterable<Object> it = s;
System.debug(f.join(it));
System.debug(it.iterator().next());
List<Integer> l = new List<Integer>{ 1, 2 };
System.debug(f.join(l));
System.debug(f.pick(new Set<Integer>{ 7 }));
