// What an Opportunity's triggers see of the fields that follow its StageName (cases/dml/380). Does nothing for a record whose name does not start
// with Sb_Stg trg or Sb_Stg flow trg (the second also runs the before-save flow Sb_Opp_Stage).The Description says what a before trigger changes.
trigger Dml_OppStageTrg on Opportunity (before insert, before update, after insert, after update) {
    for (Opportunity o : Trigger.new) {
        if (o.Name == null || !(o.Name.startsWith('Sb_Stg trg') || o.Name.startsWith('Sb_Stg flow trg'))) continue;
        System.debug(Trigger.operationType + ' new ' + Dml_OppStage.of(o));
        if (Trigger.isUpdate) System.debug(Trigger.operationType + ' old ' + Dml_OppStage.of(Trigger.oldMap.get(o.Id)));
        if (Trigger.isBefore && o.Description != null) {
            if (o.Description.contains('stage')) o.StageName = o.Description.contains('lost') ? 'Closed Lost' : 'Closed Won';
            if (o.Description.contains('prob')) o.Probability = 33;
            if (o.Description.contains('fcn')) o.ForecastCategoryName = 'Best Case';
            if (o.Description.contains('noprob')) o.Probability = null;
            if (o.Description.contains('noname')) o.ForecastCategoryName = null;
            if (o.Description.contains('reassign')) {
                o.Probability = o.Probability;
                o.ForecastCategoryName = o.ForecastCategoryName;
            }
        }
    }
}
