// Invocable method with primitive input and output, called by the flow Sb_Act_Prim.
public class Act_Prim {
    public static Integer calls = 0;

    @InvocableMethod(label='Act Prim')
    public static List<String> shout(List<String> names) {
        calls++;
        List<String> out = new List<String>();
        for (String n : names) out.add(n == null ? 'null' : n.toUpperCase() + '!');
        return out;
    }
}
