public virtual class Core_NullCall implements Comparable {
    public class ArgumentException extends Exception {}
    public static Boolean failing = false;
    public static List<String> ran = new List<String>();
    public static Core_NullCall held;
    public static String heldText;
    public static List<Core_NullCall> heldList;
    public static Core_NullCall noneStatic;
    public Core_NullCall next;

    public static void evaluated(String what) {
        ran.add(what);
        if (failing) throw new ArgumentException('from ' + what);
    }
    public static String text(String v) { evaluated('text'); return v; }
    public static Integer whole(Integer v) { evaluated('whole'); return v; }
    public static Decimal dec(Decimal v) { evaluated('dec'); return v; }
    public static Object any(Object v) { evaluated('any'); return v; }
    public static SObject record(SObject v) { evaluated('record'); return v; }
    public static List<String> texts(List<String> v) { evaluated('texts'); return v; }
    public static Set<String> textSet(Set<String> v) { evaluated('textSet'); return v; }
    public static Map<String, String> textMap(Map<String, String> v) { evaluated('textMap'); return v; }
    public static Exception error(Exception v) { evaluated('error'); return v; }
    public static Core_NullCall receiver(Core_NullCall v) { ran.add('receiver'); return v; }
    public static String fill() {
        held = new Core_NullCall();
        heldText = 'filled';
        heldList = new List<Core_NullCall>{ held };
        return 'filled';
    }
    public static String clear() {
        held = null;
        heldText = null;
        heldList = null;
        return 'filled';
    }

    public void plain(String a) { ran.add('body'); }
    public virtual void open(String a) { ran.add('body'); }
    public void two(String a, Integer b) { ran.add('body'); }
    public String back(String a) { ran.add('body'); return a; }
    public Integer compareTo(Object other) { ran.add('body'); return 0; }

    public static void show(String label, Exception e) {
        System.debug(label + (failing ? ' failing' : '') + ': ' + String.join(ran, ',') + ' | ' + (e == null ? 'no error' : e.getTypeName() + ' ' + e.getMessage()));
        ran.clear();
    }

    public void onFields() {
        try { next.plain(text('a')); show('field in a class', null); } catch (Exception e) { show('field in a class', e); }
        try { this.next.open(text('a')); show('this field in a class', null); } catch (Exception e) { show('this field in a class', e); }
        try { noneStatic.two(text('a'), whole(1)); show('static in a class', null); } catch (Exception e) { show('static in a class', e); }
        try { next?.plain(text('a')); show('safe field in a class', null); } catch (Exception e) { show('safe field in a class', e); }
    }
}
