// variant: default
// switch: enhancedEmail=false
// PLAN PROBE for an EmailMessage insert with Enhanced Email OFF (005 is the probe with it on). The org has no EmailMessage type then (no Email-to-Case in the
// conformance org), so the script does not compile: that is the recording. Without the type there is no Status and no Task copy to probe.
Account acc = new Account(Name = 'EE probe');
insert acc;
EmailMessage m = new EmailMessage(Subject = 'Out', TextBody = 'Body', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = acc.Id, Incoming = false);
insert m;
System.debug('status ' + [SELECT Status FROM EmailMessage WHERE Id = :m.Id].Status);
