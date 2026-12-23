Date d = Date.newInstance(2024, 1, 1);
System.debug([SELECT COUNT() FROM Opportunity WHERE CreatedDate > :d]);
