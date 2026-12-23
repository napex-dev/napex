// What the cases of an Opportunity's StageName (cases/dml/378-380) print: the five fields that follow the stage.
public class Dml_OppStage {
    public static String of(Opportunity o) {
        if (o == null) return 'null';
        return o.StageName + ' closed=' + o.IsClosed + ' won=' + o.IsWon + ' prob=' + o.Probability + ' ' + o.ForecastCategory + '/' + o.ForecastCategoryName;
    }
    public static void show(String label, Id id) {
        System.debug(label + ': ' + of([SELECT StageName, IsClosed, IsWon, Probability, ForecastCategory, ForecastCategoryName FROM Opportunity WHERE Id = :id]));
    }
    public static void result(String label, Database.SaveResult r) {
        String out = label + ' success=' + r.isSuccess();
        for (Database.Error e : r.getErrors()) out += ' ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields();
        System.debug(out);
    }
}
