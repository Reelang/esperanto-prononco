// the computer voice on ios: the system tts, told each word's exact sounds as ipa instead of
// guessing from the spelling. expo-speech can't pass ipa, thats the onyl reason this module exists
// (src/lib/voice.ts calls it)
import AVFoundation
import ExpoModulesCore

public final class PrononcoSpeechModule: Module {
  private let synthesizer = AVSpeechSynthesizer()
  private var delegate: SpeechDelegate?
  /// promise of the utterance being spoken. true when it ends, false when it gets cut off
  fileprivate var pending: Promise?

  public func definition() -> ModuleDefinition {
    Name("PrononcoSpeech")

    OnCreate {
      delegate = SpeechDelegate(owner: self)
      synthesizer.delegate = delegate
    }

    // parts: the text in order, each piece w/ the ipa to say it by ("" for punctuation and
    // spaces, the voice reads those as pauses)
    AsyncFunction("speak") { (parts: [[String: String]], language: String, rate: Double, promise: Promise) in
      self.finish(false)
      let text = NSMutableAttributedString()
      for part in parts {
        let piece = NSMutableAttributedString(string: part["text"] ?? "")
        if let ipa = part["ipa"], !ipa.isEmpty, piece.length > 0 {
          piece.addAttribute(NSAttributedString.Key(rawValue: AVSpeechSynthesisIPANotationAttribute), value: ipa, range: NSRange(location: 0, length: piece.length))
        }
        text.append(piece)
      }
      let utterance = AVSpeechUtterance(attributedString: text)
      utterance.voice = AVSpeechSynthesisVoice(language: language)
      utterance.rate = Float(rate) * AVSpeechUtteranceDefaultSpeechRate
      self.pending = promise
      if self.synthesizer.isSpeaking { self.synthesizer.stopSpeaking(at: .immediate) }
      self.synthesizer.speak(utterance)
    }.runOnQueue(.main)

    AsyncFunction("stop") {
      self.synthesizer.stopSpeaking(at: .immediate)
      self.finish(false)
    }.runOnQueue(.main)
  }

  fileprivate func finish(_ completed: Bool) {
    pending?.resolve(completed)
    pending = nil
  }
}

private final class SpeechDelegate: NSObject, AVSpeechSynthesizerDelegate {
  private weak var owner: PrononcoSpeechModule?
  init(owner: PrononcoSpeechModule) { self.owner = owner }
  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { owner?.finish(true) }
  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
    // a cancel that arrives after the next utterance started is for the old one, already resolved
    if !synthesizer.isSpeaking { owner?.finish(false) }
  }
}
