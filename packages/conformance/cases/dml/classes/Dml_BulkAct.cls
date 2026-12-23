// Invocable method that counts its calls, called by the after-save flow Sb_Flow_Act (cases/dml/202).
public class Dml_BulkAct {
    public static Integer calls = 0;
    public static Integer inputs = 0;

    @InvocableMethod(label='Dml Bulk Act')
    public static List<String> shout(List<String> names) {
        calls++;
        inputs += names.size();
        List<String> out = new List<String>();
        for (String n : names) out.add(n == null ? 'null' : n.toUpperCase() + '!');
        return out;
    }
}
