// dataweave namespace types: say what the case shows, then one class after each line "// next class".
public class Sb_DwCatches {
    public static void run() {
        Type caught = DataWeaveScriptException.class;
        try {
            caught = System.DataWeaveScriptException.class;
        } catch (System.DataWeaveScriptException e) {
            String message = e.getMessage();
        }
    }
}
// next class
public class Sb_DwNewScript {
    public static void run() {
        Object made = new DataWeave.Script();
    }
}
// next class
public class Sb_DwNewResult {
    public static void run() {
        Object made = new DataWeave.Result();
    }
}
// next class
public class Sb_DwUnknownMethod {
    public static void run() {
        new DataWeaveScriptResource.sbHello().nope();
    }
}
// next class
public class Sb_DwBareScript {
    public static void run(Script script) {
    }
}
// next class
public class Sb_DwBareResource {
    public static void run(sbHello script) {
    }
}
