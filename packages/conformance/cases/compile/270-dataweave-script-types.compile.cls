// dataweave script types: say what the case shows, then one class after each line "// next class".
public class Sb_DwUses {
    public static void run(Map<String, Object> input) {
        DataWeaveScriptResource.sbHello typed = new DataWeaveScriptResource.sbHello();
        DataWeave.Script script = typed;
        Object held = typed;
        Boolean isScript = held instanceof DataWeave.Script;
        DataWeave.Result result = typed.execute(input);
        result = script.execute(new Map<String, Object>());
        String text = result.getValueAsString();
        Object value = result.getValue();
        DataWeave.Script named = DataWeave.Script.createScript('sbHello');
        named = DataWeave.Script.createScript('', 'sbHello');
        String shown = typed.toString();
        List<DataWeaveScriptResource.sbHello> many = new List<DataWeaveScriptResource.sbHello>{ typed };
    }
}
// next class
public class Sb_DwLetterCase {
    public static void run() {
        dataweavescriptresource.SBHELLO typed = new DATAWEAVESCRIPTRESOURCE.sbhello();
        dataweave.script script = typed;
    }
}
// next class
public class Sb_DwMissingNew {
    public static void run() {
        Object made = new DataWeaveScriptResource.sbNope();
    }
}
// next class
public class Sb_DwMissingVariable {
    public static void run() {
        DataWeaveScriptResource.sbNope typed = null;
    }
}
// next class
public class Sb_DwMissingParameter {
    public static void run(DataWeaveScriptResource.sbNope typed) {
    }
}
// next class
public class Sb_DwArgument {
    public static void run() {
        Object made = new DataWeaveScriptResource.sbHello('x');
    }
}
// next class
public class Sb_DwOtherNamespace {
    public static void run() {
        Object made = new btcdev.DataWeaveScriptResource.sbHello();
    }
}
