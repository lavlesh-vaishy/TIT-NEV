// Default campus places (used until the admin saves places in Firestore).
// verified: true  = coordinates taken from public map listings of the place.
// verified: false = approximate pin; admin should stand at the spot and press
//                   "Meri location se pin lagao" in the admin panel to correct it.
window.DEFAULT_PLACES = [
  {
    id: "main-gate", name: "Main Entrance", hi: "मुख्य प्रवेश द्वार", cat: "gate",
    lat: 23.2612995, lng: 77.4968133, verified: true,
    photo: "images/entrance.jpg", timing: "24 घंटे",
    desc: "Anand Nagar, Hathaikheda Dam के सामने। व्हीलचेयर-सुलभ प्रवेश।"
  },
  {
    id: "admin", name: "Administration Office", hi: "प्रशासनिक कार्यालय", cat: "office",
    lat: 23.260361, lng: 77.4983591, verified: true,
    photo: "images/campus.jpg", timing: "सोम–शनि, 10:00 – 4:00",
    desc: "प्रवेश प्रक्रिया, फीस जमा, प्रमाण पत्र और विद्यार्थी सहायता। फोन: 0755-2751679"
  },
  {
    id: "tit-main", name: "T.I.T Main Building", hi: "टी.आई.टी मुख्य भवन", cat: "academic",
    lat: 23.261206, lng: 77.49817, verified: true,
    photo: "images/main-building.jpg", timing: "सोम–शनि, 8:00 – 5:00",
    desc: "मुख्य शैक्षणिक भवन – कक्षाएँ और विभाग।"
  },
  {
    id: "tit-college", name: "TIT Academic Block", hi: "शैक्षणिक भवन", cat: "academic",
    lat: 23.2595068, lng: 77.4980689, verified: true,
    photo: "images/academic-block.jpg", timing: "सोम–शनि, 8:00 – 5:00",
    desc: "कक्षाएँ, स्मार्ट क्लासरूम और विभाग कार्यालय।"
  },
  {
    id: "auditorium", name: "TIT Auditorium", hi: "सभागार", cat: "hall",
    lat: 23.2604783, lng: 77.4999649, verified: true,
    photo: "images/i-love-tit.jpg", timing: "कार्यक्रम के अनुसार",
    desc: "सेमिनार, सांस्कृतिक कार्यक्रम और समारोह।"
  },
  {
    id: "cafeteria", name: "Cafeteria", hi: "कैंटीन", cat: "food",
    lat: 23.2594602, lng: 77.4996675, verified: true,
    photo: "images/cafeteria.jpg", timing: "सोम–शनि, 8:00 – 4:00",
    desc: "नाश्ता, भोजन, चाय-कॉफ़ी और पेय पदार्थ।"
  },
  {
    id: "library", name: "Central Library", hi: "पुस्तकालय", cat: "library",
    lat: 23.2607, lng: 77.4985, verified: false,
    photo: "images/library.jpg", timing: "सभी कार्यदिवस, सुबह 8:00 – रात 8:00 · पठन कक्ष रविवार व राजपत्रित अवकाश पर बंद",
    desc: "48,000+ किताबें, 6,950 वर्ग फुट, 20 कंप्यूटर वाली डिजिटल लाइब्रेरी, DELNET और NPTEL वीडियो लेक्चर।"
  },
  {
    id: "computer-lab", name: "Computer Lab", hi: "कंप्यूटर लैब", cat: "lab",
    lat: 23.2600, lng: 77.4978, verified: false,
    photo: "images/computer-lab.jpg", timing: "सोम–शुक्र, 10:00 – 5:00",
    desc: "कंप्यूटर, हाई-स्पीड इंटरनेट, प्रिंटर।"
  },
  {
    id: "garden", name: "Technocrats Park", hi: "उद्यान", cat: "park",
    lat: 23.26167, lng: 77.49833, verified: true,
    photo: "images/garden.jpg", timing: "दिन भर",
    desc: "हरा-भरा उद्यान और बैठने की जगह।"
  },
  {
    id: "accessibility", name: "Accessibility Help Desk", hi: "दिव्यांग सहायता डेस्क", cat: "access",
    lat: 23.26045, lng: 77.49845, verified: false,
    photo: "images/academic-block.jpg", timing: "सोम–शनि, 9:00 – 5:00",
    desc: "व्हीलचेयर रैंप, लिफ्ट, दिव्यांग शौचालय। व्हीलचेयर प्रशासनिक कार्यालय से निःशुल्क।"
  }
];

window.CAT_ICONS = {
  gate: "🚪", office: "🏢", academic: "🏫", hall: "🎭", food: "🍽️",
  library: "📚", lab: "💻", park: "🌳", access: "♿", hostel: "🛏️", other: "📍"
};
