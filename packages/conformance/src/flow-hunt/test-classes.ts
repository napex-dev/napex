// The Apex around the questions, the same text for the org and for Napex: a helper that reports what a flow gave, and one test method for each run, so that one failure hides nothing.

export const HELPER_NAME = 'Hq_T';
export const CLASS_API_VERSION = 62;
const FIRST_METHOD_LINE = 3;

export const HELPER = `@IsTest
public class Hq_T {
    public static List<String> said = new List<String>();
    public static void say(String s) { said.add(s); }
    public static String show(Object o) {
        if (o == null) return 'null';
        if (o instanceof SObject || o instanceof List<SObject>) return JSON.serialize(o).replaceAll('"attributes":\\\\{[^}]*\\\\},?', '');
        if (o instanceof Datetime) return ((Datetime) o).formatGmt('yyyy-MM-dd HH:mm:ss') + 'Z';
        return String.valueOf(o);
    }
    public static String err(Exception e) {
        String s = e.getTypeName() + ': ' + e.getMessage();
        if (e instanceof DmlException) s += ' [' + ((DmlException) e).getDmlStatusCode(0) + ' ' + ((DmlException) e).getDmlFieldNames(0) + ']';
        return s;
    }
    public static Flow.Interview go(String f, Map<String, Object> i, String outs) {
        Integer q = Limits.getQueries(), r = Limits.getQueryRows(), d = Limits.getDmlStatements(), w = Limits.getDmlRows();
        Flow.Interview iv = Flow.Interview.createInterview(f, i);
        try { iv.start(); } catch (Exception e) { say('threw ' + err(e)); }
        for (String o : outs.split(',')) if (o != '') {
            try { say(o + ' = ' + show(iv.getVariableValue(o))); } catch (Exception e) { say(o + ' unreadable: ' + e.getMessage()); }
        }
        say('limits: queries ' + (Limits.getQueries() - q) + ', query rows ' + (Limits.getQueryRows() - r) + ', dml ' + (Limits.getDmlStatements() - d) + ', dml rows ' + (Limits.getDmlRows() - w));
        return iv;
    }
    public static void done() { throw new AnswerException(String.join(said, '\\n')); }
    public class AnswerException extends Exception {}
}`;

export const methodOf = (method: string, flow: string, code: string): string =>
  `    @IsTest static void ${method}() { String F = '${flow}'; try { ${code.replaceAll('\n', ' ')} } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.done(); }`;

export const testClass = (name: string, methods: readonly string[]): string => `@IsTest\nprivate class ${name} {\n${methods.join('\n')}\n}`;

export const methodAtLine = (line: number): number => line - FIRST_METHOD_LINE;

export const saidIn = (message: string): string => message.replace(/^Hq_T\.AnswerException:? ?/, '');
