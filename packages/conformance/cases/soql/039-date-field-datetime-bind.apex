Datetime dt = Datetime.newInstanceGmt(2024, 1, 1, 12, 0, 0);
System.debug([SELECT COUNT() FROM Opportunity WHERE CloseDate > :dt]);
