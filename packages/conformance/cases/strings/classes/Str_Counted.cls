public class Str_Counted {
    public static List<String> calls = new List<String>();
    private String name;
    public Str_Counted(String name) { this.name = name; }
    public override String toString() {
        calls.add(name);
        return 'v' + calls.size();
    }
}
