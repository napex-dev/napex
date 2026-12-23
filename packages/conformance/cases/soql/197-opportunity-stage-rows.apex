for (OpportunityStage s : [SELECT MasterLabel, ApiName, IsActive, IsClosed, IsWon, SortOrder, DefaultProbability, ForecastCategoryName FROM OpportunityStage ORDER BY SortOrder]) {
    System.debug(s.SortOrder + ' ' + s.MasterLabel + ' active=' + s.IsActive + ' closed=' + s.IsClosed + ' won=' + s.IsWon + ' prob=' + s.DefaultProbability + ' ' + s.ForecastCategoryName);
}
System.debug([SELECT COUNT() FROM OpportunityStage WHERE IsWon = true]);
