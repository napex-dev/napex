// test for names: which names of classes and triggers testFor finds, and the error of those it does not.
// helper
public class Sb_TF_Thing { public class Nested {} }
// next class
// helper
public interface Sb_TF_Face {}
// next class
// helper
public enum Sb_TF_Enum { A }
// next class
// helper
trigger Sb_TF_Trg on Account (before insert) {}
// next class
// helper
public class Sb_TF_Broken { Integer i = 'a'; }
// next class
// helper
trigger Sb_TF_BrokenTrg on Account (before insert) { Integer i = 'a'; }
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing') private class Sb_TF_1 {}
// next class
@IsTest(testFor='apexclass:sb_tf_thing') private class Sb_TF_2 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Nope') private class Sb_TF_3 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Trg') private class Sb_TF_4 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Face') private class Sb_TF_5 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Enum') private class Sb_TF_6 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Trg') private class Sb_TF_7 {}
// next class
@IsTest(testFor='apextrigger:sb_tf_trg') private class Sb_TF_8 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Nope') private class Sb_TF_9 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Thing') private class Sb_TF_10 {}
// next class
@IsTest(testFor='ApexTrigger: Sb_TF_Trg') private class Sb_TF_11 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing, ApexTrigger:Sb_TF_Trg') private class Sb_TF_12 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Nope, ApexClass:Sb_TF_Nope') private class Sb_TF_13 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Nope, ApexClass:Sb_TF_Nope2') private class Sb_TF_14 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing.Nested') private class Sb_TF_15 {}
// next class
@IsTest(testFor='ApexClass:Nested') private class Sb_TF_16 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing.Nope') private class Sb_TF_17 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Nope.Nested') private class Sb_TF_18 {}
// next class
@IsTest(testFor='ApexClass:c.Sb_TF_Thing') private class Sb_TF_19 {}
// next class
@IsTest(testFor='ApexClass:c__Sb_TF_Thing') private class Sb_TF_20 {}
// next class
@IsTest(testFor='ApexClass:c.Sb_TF_Nope') private class Sb_TF_21 {}
// next class
@IsTest(testFor='ApexClass:c__Sb_TF_Nope') private class Sb_TF_22 {}
// next class
@IsTest(testFor='ApexClass:nope.Sb_TF_Thing') private class Sb_TF_23 {}
// next class
@IsTest(testFor='ApexClass:nope__Sb_TF_Thing') private class Sb_TF_24 {}
// next class
@IsTest(testFor='ApexClass:btcdev.Async') private class Sb_TF_25 {}
// next class
@IsTest(testFor='ApexClass:btcdev__Async') private class Sb_TF_26 {}
// next class
@IsTest(testFor='ApexClass:btcdev.Nope') private class Sb_TF_27 {}
// next class
@IsTest(testFor='ApexClass:btcdev__Nope') private class Sb_TF_28 {}
// next class
@IsTest(testFor='ApexClass:Async') private class Sb_TF_29 {}
// next class
@IsTest(testFor='ApexClass:String') private class Sb_TF_30 {}
// next class
@IsTest(testFor='ApexClass:System.String') private class Sb_TF_31 {}
// next class
@IsTest(testFor='ApexClass:Database') private class Sb_TF_32 {}
// next class
@IsTest(testFor='ApexClass:System.Database') private class Sb_TF_33 {}
// next class
@IsTest(testFor='ApexClass:System') private class Sb_TF_34 {}
// next class
@IsTest(testFor='ApexClass:Account') private class Sb_TF_35 {}
// next class
@IsTest(testFor='ApexClass:Schema.Account') private class Sb_TF_36 {}
// next class
@IsTest(testFor='ApexClass:System.Nope') private class Sb_TF_37 {}
// next class
@IsTest(testFor='ApexTrigger:c.Sb_TF_Trg') private class Sb_TF_38 {}
// next class
@IsTest(testFor='ApexTrigger:c__Sb_TF_Trg') private class Sb_TF_39 {}
// next class
@IsTest(testFor='ApexTrigger:c.Sb_TF_Nope') private class Sb_TF_40 {}
// next class
@IsTest(testFor='ApexTrigger:c__Sb_TF_Nope') private class Sb_TF_41 {}
// next class
@IsTest(testFor='ApexTrigger:nope.Sb_TF_Trg') private class Sb_TF_42 {}
// next class
@IsTest(testFor='ApexTrigger:nope__Sb_TF_Trg') private class Sb_TF_43 {}
// next class
@IsTest(testFor='ApexTrigger:btcdev.Nope') private class Sb_TF_44 {}
// next class
@IsTest(testFor='ApexTrigger:btcdev__Nope') private class Sb_TF_45 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing.') private class Sb_TF_46 {}
// next class
@IsTest(testFor='ApexClass:.Sb_TF_Thing') private class Sb_TF_47 {}
// next class
@IsTest(testFor='ApexClass:Sb TF') private class Sb_TF_48 {}
// next class
@IsTest(testFor='ApexClass:a.b.c') private class Sb_TF_49 {}
// next class
@IsTest(testFor='ApexTrigger:a.b.c') private class Sb_TF_50 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Broken') private class Sb_TF_51 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_BrokenTrg') private class Sb_TF_52 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_53') private class Sb_TF_53 {}
// next class
@IsTest(testFor='ApexClass:Nested') private class Sb_TF_54 { class Nested {} }
// next class
@IsTest private class Sb_TF_55 { @IsTest(testFor='ApexTrigger:Sb_TF_Nope') class Nested {} }
// next class
@IsTest private class Sb_TF_56 { @IsTest(testFor='ApexClass:Sb_TF_Nope') class Nested {} }
// next class
@IsTest(testFor='ApexTrigger:Sb_Event_Trg') private class Sb_TF_57 {}
// next class
@IsTest(testFor='ApexTrigger:sb_event_trg') private class Sb_TF_58 {}
// next class
@IsTest(testFor='ApexTrigger:SB_TF_TRG') private class Sb_TF_59 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Trg,') private class Sb_TF_60 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_TF_Trg:a') private class Sb_TF_61 {}
// next class
@IsTest(testFor='ApexClass:sb_tf_thing.nested') private class Sb_TF_62 {}
// next class
@IsTest(testFor='ApexClass:BTCDEV.async') private class Sb_TF_63 {}
// next class
@IsTest(testFor='ApexClass:btcdev.Async.Nope') private class Sb_TF_64 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing.Nested.Nope') private class Sb_TF_65 {}
// next class
@IsTest(testFor='ApexClass:sb_tf_nope') private class Sb_TF_66 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Nope, ApexTrigger:Sb_TF_Nope') private class Sb_TF_67 {}
// next class
@IsTest(testFor='a, ApexClass:Sb_TF_Nope') private class Sb_TF_68 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Nope, a') private class Sb_TF_69 {}
// next class
@IsTest(testFor='ApexClass:, ApexClass:Sb_TF_Nope') private class Sb_TF_70 {}
// next class
@IsTest(testFor='ApexTrigger:btcdev.AsyncBatchFailureTrigger') private class Sb_TF_71 {}
// next class
@IsTest(testFor='ApexTrigger:btcdev__AsyncBatchFailureTrigger') private class Sb_TF_72 {}
// next class
@IsTest(testFor='ApexTrigger:AsyncBatchFailureTrigger') private class Sb_TF_73 {}
// next class
@IsTest(testFor='ApexTrigger:BTCDEV.asyncbatchfailuretrigger') private class Sb_TF_74 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing:a') private class Sb_TF_75 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_Event_Trg ApexTrigger:Sb_Event_Trg') private class Sb_TF_76 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing..') private class Sb_TF_77 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_Event_Trg.') private class Sb_TF_78 {}
// next class
@IsTest(testFor='ApexTrigger:Sb_Event_Trg ') private class Sb_TF_79 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing ') private class Sb_TF_80 {}
// next class
@IsTest(testFor='ApexClass:System.') private class Sb_TF_81 {}
// next class
@IsTest(testFor='ApexClass:btcdev.') private class Sb_TF_82 {}
// next class
@IsTest(testFor='ApexClass:.') private class Sb_TF_83 {}
// next class
@IsTest(testFor='ApexTrigger:.') private class Sb_TF_84 {}
// next class
@IsTest(testFor='ApexClass::a') private class Sb_TF_85 {}
// next class
@IsTest(testFor='ApexTrigger::a') private class Sb_TF_86 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Thing . Nested') private class Sb_TF_87 {}
