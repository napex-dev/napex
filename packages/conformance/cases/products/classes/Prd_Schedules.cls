// The schedules of a line item as one line (cases/products/001). Apart from Prd_Trace: with product schedules off OpportunityLineItemSchedule is not a type, and this class does not compile.
public class Prd_Schedules {
    // The schedules of one line item in the order they were made, as "Type Quantity/Revenue date".
    public static String of(Id lineId) {
        List<String> rows = new List<String>();
        for (OpportunityLineItemSchedule s : [SELECT Type, Quantity, Revenue, ScheduleDate FROM OpportunityLineItemSchedule WHERE OpportunityLineItemId = :lineId ORDER BY CreatedDate, Id]) {
            rows.add(s.Type + ' q' + s.Quantity + ' r' + s.Revenue + ' ' + s.ScheduleDate);
        }
        return rows.size() + ' [' + String.join(rows, '; ') + ']';
    }
}
