// Apex and flow parts that questions of several subjects share.
export const D10 = 'Date.newInstance(2026, 3, 10)', T10 = 'Datetime.newInstanceGmt(2026, 3, 10, 0, 0, 0)';
export const loopOver = (body: readonly object[], x = {}): object[] => [{ loops: [{ name: 'L', collectionReference: 'vRows', iterationOrder: 'Asc', nextValueConnector: 'In', ...x }] }, ...body];
export const three = "insert new List<Account>{new Account(Name = 'hq1', Site = 'hq'), new Account(Name = 'hq2', Site = 'hq'), new Account(Name = 'hq3', Site = 'other')};";
export const left = "for (Account x : [SELECT Name, Site, Description FROM Account WHERE Name LIKE 'hq%' ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.Description);";
export const locked = "Account k = [SELECT Id FROM Account WHERE Name = 'hq2']; insert new Case(AccountId = k.Id, Subject = 'keeps it');";
export const go = (map = '', outs = 'vOut', before = '', after = '') => `${before} Hq_T.go(F, new Map<String, Object>{${map}}, '${outs}'); ${after}`;
export const clean = (s: string) => s.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
