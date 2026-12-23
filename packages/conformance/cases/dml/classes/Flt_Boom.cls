// Invocable method that throws, called by the flows Sb_Flow_Fault, Sb_Flow_Fault_Caught and Sb_Fault_Auto (cases dml/180-189).
public class Flt_Boom {
    @InvocableMethod(label='Flt Boom')
    public static void boom(List<String> names) {
        throw new IllegalArgumentException('boom ' + names[0]);
    }
}
