// Invocable method that tells the scale of the Decimal a flow hands it, called by the flows Sb_Pass and Sb_Pass_Child.
public class Sb_ScaleSee {
    public class Input {
        @InvocableVariable public Decimal value;
        @InvocableVariable public Date day;
    }
    public class Output {
        @InvocableVariable public String seen;
        @InvocableVariable public Decimal back;
        @InvocableVariable public Integer whole;
    }

    @InvocableMethod(label='Sb Scale See')
    public static List<Output> see(List<Input> inputs) {
        List<Output> outputs = new List<Output>();
        for (Input i : inputs) {
            Output o = new Output();
            o.seen = i.day != null ? 'date ' + i.day : i.value == null ? 'null' : i.value + ' s' + i.value.scale();
            o.back = i.value;
            o.whole = i.value == null ? null : i.value.intValue();
            outputs.add(o);
        }
        return outputs;
    }
}
