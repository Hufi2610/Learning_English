// =========================
// API CONFIG
// =========================

// Thay URL này bằng Web App URL của Apps Script
const API_URL =
    "https://script.google.com/macros/s/AKfycbx2thIEhLhFPReyBhX5KgABCsyKICQJg60SoJmYYb423FTZoBf0kdtPV7JBSeb9A8iC7A/exec";


// =========================
// Data
// =========================

let words = [];

let page = 1;

const limit = 100;

let loading = false;

let hasMore = true;

const list = document.getElementById("wordList");

const modal = document.getElementById("modal");

const ipaCache = {};

let editingId = null;



// =========================
// Load Data From API
// =========================

async function loadWords(reset = false) {


    if (loading) return;


    if (!hasMore && !reset)
        return;



    loading = true;



    if (reset) {

        page = 1;

        words = [];

        hasMore = true;

        list.innerHTML = "";

    }



    try {


        const response = await fetch(

            `${API_URL}?action=list&page=${page}&limit=${limit}`

        );



        const result =
            await response.json();



        if (result.success) {



            words =
                words.concat(
                    result.data
                );



            render(words);



            hasMore =
                result.hasMore;



            page++;


        }



    }

    catch (err) {


        console.error(
            err
        );


    }



    loading = false;


}



// =========================
// Start App
// =========================

loadWords(true);




// =========================
// Render
// =========================

function render(data) {

    const totalWords =
        document.getElementById("totalWords");

    if (totalWords) {
        totalWords.innerText = data.length;
    }

    if (data.length === 0) {

        list.innerHTML = `
            <p style="padding:20px">
                No data
            </p>
        `;

        return;
    }

    list.innerHTML = `

    <div class="table-wrapper">

        <table class="vocab-table">

            <thead>
                <tr>
                    <th>Từ vựng</th>
                    <th>IPA</th>
                    <th>Nghĩa</th>
                    <th>Từ đồng nghĩa</th>
                    <th>🔊</th>
                </tr>
            </thead>

            <tbody>

                ${data.map(item => `

                    <tr
                        class="word-row"
                        onclick="editWord(${item.id})">

                        <td>
                            <strong>${item.word}</strong>
                        </td>

                        <td>
                            ${item.ipa || ""}
                        </td>

                        <td>
                            ${item.meaning || ""}
                        </td>

                        <td>
                            ${item.synonym || ""}
                        </td>

                        <td>

                            <button
                                class="sound-btn"
                                onclick="
                                    event.stopPropagation();
                                    speak('${item.word}')
                                ">
                                🔊
                            </button>

                        </td>

                    </tr>

                `).join("")}

            </tbody>

        </table>

    </div>
    `;
}





// =========================
// Search
// =========================

document
    .getElementById("search")
    .addEventListener(
        "input",
        function () {


            const q =
                this.value
                    .trim()
                    .toLowerCase();



            const result =
                words.filter(x =>



                    (x.word || "")
                        .toLowerCase()
                        .includes(q)



                    ||



                    (x.ipa || "")
                        .toLowerCase()
                        .includes(q)



                    ||



                    (x.meaning || "")
                        .toLowerCase()
                        .includes(q)



                    ||



                    (x.synonym || "")
                        .toLowerCase()
                        .includes(q)



                );



            render(result);



        });






// =========================
// Speak
// =========================

function speak(text) {


    speechSynthesis.cancel();


    const speech =
        new SpeechSynthesisUtterance(text);



    speech.lang =
        "en-US";


    speech.rate =
        0.95;


    speech.pitch =
        1;



    speechSynthesis.speak(
        speech
    );


}





// =========================
// Add Button
// =========================


document
    .getElementById("addBtn")
    .onclick = () => {


        editingId = null;

        document.getElementById(
            "deleteBtn"
        ).style.display = "none";


        document
            .getElementById("modalTitle")
            .innerText =
            "Add New Word";



        document
            .getElementById("saveBtn")
            .innerText =
            "Save";



        document
            .querySelectorAll(
                ".modal-content input"
            )
            .forEach(
                x => x.value = ""
            );



        modal.style.display =
            "flex";



        document
            .getElementById("txtWord")
            .focus();


    };





// =========================
// Close Modal
// =========================


document
    .getElementById("cancelBtn")
    .onclick =
    closeModal;



window.onclick =
    function (e) {


        if (e.target === modal) {

            closeModal();

        }


    };



function closeModal() {

    modal.style.display =
        "none";

}





// =========================
// Edit Word
// =========================


function editWord(id) {



    editingId = id;

    document.getElementById(
        "deleteBtn"
    ).style.display = "block";

    const item =
        words.find(
            x => x.id == id
        );


    if (!item)
        return;


    document
        .getElementById("modalTitle")
        .innerText =
        "Edit Word";



    document
        .getElementById("saveBtn")
        .innerText =
        "Update";



    document
        .getElementById("txtWord")
        .value =
        item.word;



    document
        .getElementById("txtIPA")
        .value =
        item.ipa;



    document
        .getElementById("txtMeaning")
        .value =
        item.meaning;



    document
        .getElementById("txtSynonym")
        .value =
        item.synonym;



    modal.style.display =
        "flex";

}
// =========================
// Delete Word API
// =========================

async function deleteWord(id) {


    if (!confirm("Delete this word?")) {

        return;

    }

    const oldWords = [...words];
    words = words.filter(x => x.id !== id);
    render(words);

    try {


        const response = await fetch(
            API_URL,
            {

                method: "POST",

                headers: {
                    "Content-Type": "text/plain;charset=utf-8"
                },


                body: JSON.stringify({

                    action: "delete",

                    id: id

                })

            }
        );



        const result =
            await response.json();



        if (result.success) {


            loadWords();


        }
        else {


            alert(
                "Delete failed"
            );


        }



    }
    catch (error) {


        console.error(error);


        alert(
            "Cannot delete data"
        );


    }


}







// =========================
// IPA API
// =========================

async function getIPA(word) {


    word =
        word.toLowerCase();



    if (ipaCache[word]) {

        return ipaCache[word];

    }



    try {


        const res =
            await fetch(

                `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`

            );



        if (!res.ok) {


            ipaCache[word] = word;


            return word;


        }



        const data =
            await res.json();



        let ipa = "";



        if (data[0].phonetic) {


            ipa =
                data[0].phonetic;


        }
        else if (data[0].phonetics) {



            const p =
                data[0].phonetics.find(
                    x => x.text
                );



            ipa =
                p ? p.text : "";


        }




        ipa =
            ipa || word;



        ipaCache[word] = ipa;



        return ipa;



    }
    catch {


        return word;


    }



}







// =========================
// Generate IPA Sentence
// =========================

async function generateIPA(text) {



    const arr =
        text.match(/[A-Za-z']+/g);



    if (!arr) {

        return "";

    }



    const result = [];



    for (const word of arr) {


        result.push(

            await getIPA(word)

        );


    }



    return result.join(" ");



}






// =========================
// Auto Generate IPA
// =========================

document
    .getElementById("txtWord")
    .addEventListener(
        "blur",
        async function () {



            const word =
                this.value.trim();



            const ipaInput =
                document.getElementById("txtIPA");



            if (!word) {

                return;

            }



            if (
                ipaInput.value.trim() !== ""
            ) {

                return;

            }



            ipaInput.placeholder =
                "Generating...";



            ipaInput.value =
                await generateIPA(word);



            ipaInput.placeholder =
                "IPA";



        });








// =========================
// Save / Update API
// =========================

document
    .getElementById("saveBtn")
    .onclick =
    async function () {



        const word =
            document
                .getElementById("txtWord")
                .value
                .trim();



        let ipa =
            document
                .getElementById("txtIPA")
                .value
                .trim();



        const meaning =
            document
                .getElementById("txtMeaning")
                .value
                .trim();



        const synonym =
            document
                .getElementById("txtSynonym")
                .value
                .trim();





        if (!word) {


            alert(
                "Please enter word"
            );


            return;


        }






        if (!ipa) {



            const btn =
                document
                    .getElementById("saveBtn");



            btn.disabled = true;



            btn.innerText =
                "Generating IPA...";



            ipa =
                await generateIPA(word);



            btn.disabled = false;



            btn.innerText =
                editingId
                    ?
                    "Update"
                    :
                    "Save";


        }





        const data = {


            action:
                editingId
                    ?
                    "update"
                    :
                    "add",



            id:
                editingId,



            word: word,


            ipa: ipa,


            meaning: meaning,


            synonym: synonym


        };
        if (editingId) {

            const index = words.findIndex(
                x => x.id == editingId
            );

            if (index !== -1) {

                words[index] = {
                    ...words[index],
                    word,
                    ipa,
                    meaning,
                    synonym
                };

            }

        }
        else {

            words.push(data);

        }

        render(words);
        afterSave();



        try {


            const response =
                await fetch(

                    API_URL,

                    {

                        method: "POST",


                        headers: {


                            "Content-Type":
                                "text/plain;charset=utf-8"


                        },


                        body:
                            JSON.stringify(data)


                    }

                );




            const result =
                await response.json();




            if (result.success) {



                afterSave();



            }
            else {


                alert(
                    "Save failed"
                );


            }





        }
        catch (error) {


            console.error(error);


            alert(
                "API error"
            );


        }




    };









// =========================
// After Save
// =========================

function afterSave() {



    editingId = null;



    closeModal();




    document
        .getElementById("modalTitle")
        .innerText =
        "Add New Word";



    document
        .getElementById("saveBtn")
        .innerText =
        "Save";




    document
        .querySelectorAll(
            ".modal-content input"
        )
        .forEach(
            x => x.value = ""
        );




    loadWords();



}









// =========================
// Enter Save
// =========================

document
    .querySelectorAll(
        ".modal-content input"
    )
    .forEach(
        input => {


            input.addEventListener(
                "keydown",
                function (e) {



                    if (e.key === "Enter") {



                        document
                            .getElementById("saveBtn")
                            .click();



                    }



                });



        });







// =========================
// ESC Close Modal
// =========================

document
    .addEventListener(
        "keydown",
        function (e) {



            if (e.key === "Escape") {


                closeModal();


            }



        });
const loader =
    document.getElementById("loader");



const observer =
    new IntersectionObserver(
        (entries) => {


            if (
                entries[0].isIntersecting
            ) {

                loadWords();

            }


        },
        {
            threshold: 1
        });


observer.observe(loader);
document
    .getElementById("deleteBtn")
    .onclick = function () {

        if (!editingId) {
            return;
        }

        deleteWord(editingId);

        closeModal();
    };