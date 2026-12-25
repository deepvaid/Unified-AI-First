import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isSignOff } from '../../src/davinci/phrases.ts'

test('a spoken goodbye ends the hands-free session; anything with a request in it does not', () => {
  const table: Array<[string, boolean]> = [
    ["Thanks, that's all", true],
    ["thanks that's all", true], // dictation drops the comma
    ["Okay thanks, that's it for now", true],
    ["That's everything for today, thank you", true],
    ['Goodbye', true],
    ['Bye Da Vinci', true],
    ['Thank you Da Vinci, goodbye.', true],
    ["I'm done", true],
    ['Stop listening', true],
    ['No that is it thanks', true],
    ['No, that is it, thanks', true],
    ['I am done', true],
    ['Nothing else', true],
    ['No more questions', true],
    ['You can stop now', true],
    ['Thank you Da Vinci bye', true],
    ['End the conversation', true],
    ['thanks for your help bye', true],
    ["okay thank you for your help that's all", true],
    ["I'm good for now", true],
    ["that's all for tonight", true],
    ['turn off the mic', true],
    ['have a good night', true],
    ['all good thank you', true],
    ["we're good thanks", true],
    ["that's all I needed thanks bye", true],
    ['catch you later', true],
    ['have a great sale ready for friday', false],
    ['is it all good with my orders', false],
    ['cool thanks bye', true],
    ["i think that's all", true],
    ["i'm done here", true],
    // A thank-you alone keeps the mic open — the merchant may have more to ask.
    ['Thanks', false],
    ['Thank you so much', false],
    ['Thanks for the help', false],
    ["I'm good at sales", false],
    // Requests and questions that merely contain a goodbye word.
    ["That's all the revenue?", false],
    ['No', false],
    ['Stop', false], // in a campaign brief it pauses the brief
    ['Stop the welcome journey', false],
    ['You can stop the campaign now', false],
    ['Nothing else is selling', false],
    ["Is that all?", false],
    ["I'm done with the campaign, now show revenue", false],
    ['Stop listening to my competitors', false],
    ['Say goodbye to lapsed customers with a win-back journey', false],
    ["How's revenue this week?", false],
  ]
  for (const [text, expected] of table) assert.equal(isSignOff(text), expected, text)
})
