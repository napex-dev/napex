// Invocable method over an @InvocableVariable class, called by the flows Sb_Act_Typed and Sb_Act_Auto_Typed.
public class Act_Typed {
    public static Integer calls = 0;

    public class Req {
        @InvocableVariable(required=true) public String name;
        @InvocableVariable public Integer times;
        @InvocableVariable public Boolean loud;
    }
    public class Res {
        @InvocableVariable public String text;
        @InvocableVariable public Integer total;
    }

    @InvocableMethod(label='Act Typed')
    public static List<Res> repeat(List<Req> reqs) {
        calls++;
        List<Res> out = new List<Res>();
        for (Req r : reqs) {
            Res s = new Res();
            Integer n = r.times == null ? 1 : r.times;
            s.text = '';
            for (Integer i = 0; i < n; i++) s.text += (r.loud == true ? r.name.toUpperCase() : r.name);
            s.total = n;
            out.add(s);
        }
        return out;
    }
}
