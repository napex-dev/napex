// test for in one deploy: a trigger deployed beside the test class is found only as it is written, and a class that does not compile refuses the test class in words of its own.
// helper
trigger Sb_TF_Trg on Account (before insert) {}
// next class
// helper
public class Sb_TF_Broken { Integer i = 'a'; }
// next class
@IsTest(testFor='apextrigger:sb_tf_trg') private class Sb_TF_8 {}
// next class
@IsTest(testFor='ApexClass:Sb_TF_Broken') private class Sb_TF_51 {}
// next class
@IsTest(testFor='ApexTrigger:SB_TF_TRG') private class Sb_TF_59 {}
