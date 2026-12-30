for (String m : new List<String>{ 'in', 'notin', 'contains', 'starts', 'ends', 'linkin', 'linkcontains' }) {
    for (String suffix : new List<String>{ '', '_caught' }) {
        for (String text : new List<String>{ 'abc', null }) {
            Sb_FiltType__c row = new Sb_FiltType__c(Name = 'rt_' + m + suffix, Area__c = text);
            Database.SaveResult saved = Database.insert(row, false);
            String line = m + suffix + ' ' + text + ' = ' + saved.isSuccess();
            for (Database.Error e : saved.getErrors()) line += ' ' + e.getStatusCode() + ' | ' + e.getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X') + ' | ' + e.getFields();
            System.debug(line);
            for (Task t : [SELECT Description FROM Task WHERE Subject = 'filtfault']) System.debug(m + ' fault = ' + t.Description);
            delete [SELECT Id FROM Task WHERE Subject = 'filtfault'];
        }
    }
}
try {
    insert new Sb_FiltType__c(Name = 'rt_in', Area__c = 'abc');
} catch (DmlException e) {
    System.debug('thrown = ' + e.getTypeName() + ' ' + e.getDmlStatusCode(0) + ' | ' + e.getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X'));
}
