// Invocable method that throws, called by the flow Sb_Act_Fail.
public class Act_Fail {
    @InvocableMethod(label='Act Fail')
    public static void boom(List<String> names) {
        throw new IllegalArgumentException('boom ' + names[0]);
    }
}
