// A semi join sub select may only select an id field: DeveloperName is refused when the script compiles.
System.debug([SELECT COUNT() FROM Group WHERE DeveloperName IN (SELECT DeveloperName FROM UserRole)]);
