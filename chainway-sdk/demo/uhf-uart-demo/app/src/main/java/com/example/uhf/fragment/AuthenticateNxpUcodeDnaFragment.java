package com.example.uhf.fragment;

import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.CompoundButton;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;

import androidx.fragment.app.Fragment;

import com.example.uhf.R;
import com.example.uhf.activity.UHFMainActivity;
import com.example.uhf.tools.StringUtils;
import com.rscja.deviceapi.RFIDWithUHFUART;
import com.rscja.deviceapi.entity.FilterEntity;

import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;


public class AuthenticateNxpUcodeDnaFragment extends KeyDwonFragment implements View.OnClickListener {

    // Filter controls
    private CheckBox cb_filter;
    private LinearLayout layoutFilterContent;
    private EditText etPtr_filter;
    private EditText etLen_filter;
    private EditText etData_filter;
    private RadioButton rbEPC_filter;
    private RadioButton rbTID_filter;
    private RadioButton rbUser_filter;

    // AES Authenticate controls
    private RadioGroup rgKeyIdAuth;
    private RadioButton rbKeyId0Auth;
    private RadioButton rbKeyId1Auth;
    private EditText EtData;
    private EditText EtReslutData;
    private Button btnAuthenticate;

    // AES Decode controls
    private EditText etAesKey;
    private EditText etAesData;
    private EditText etCtam1;
    private EditText etTrndTam1;
    private EditText etAesMessage;
    private Button btnDecode;

    // Read/Write/Activate controls
    private RadioGroup rgKeyId;
    private RadioButton rbKeyId0;
    private RadioButton rbKeyId1;
    private EditText etRwaData;
    private Button btnRead;
    private Button btnWrite;
    private Button btnActivate;

    private UHFMainActivity mContext;
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

    }

    @Override
    public View onCreateView(LayoutInflater inflater, ViewGroup container,
                             Bundle savedInstanceState) {
        // Inflate the layout for this fragment
        View view= inflater.inflate(R.layout.fragment_authenticate_nxp_ucode_dna, container, false);
        initView(view);
        return view;
    }
    @Override
    public void onActivityCreated(Bundle savedInstanceState) {
        super.onActivityCreated(savedInstanceState);
        mContext = (UHFMainActivity) getActivity();
        mContext.currentFragment = this;
    }
    private void initView(View view) {
        // Initialize Filter controls
        cb_filter = view.findViewById(R.id.cb_filter);
        layoutFilterContent = view.findViewById(R.id.layoutFilterContent);
        etPtr_filter = view.findViewById(R.id.etPtr_filter);
        etLen_filter = view.findViewById(R.id.etLen_filter);
        etData_filter = view.findViewById(R.id.etData_filter);
        rbEPC_filter = view.findViewById(R.id.rbEPC_filter);
        rbTID_filter = view.findViewById(R.id.rbTID_filter);
        rbUser_filter = view.findViewById(R.id.rbUser_filter);

        etData_filter.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {

            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {

            }

            @Override
            public void afterTextChanged(Editable s) {
                int length = etData_filter.getText().toString().trim().length();
                etLen_filter.setText(String.valueOf(length * 4));
            }
        });
        // Set CheckBox listener to show/hide filter content
        cb_filter.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener() {
            @Override
            public void onCheckedChanged(CompoundButton buttonView, boolean isChecked) {
                layoutFilterContent.setVisibility(isChecked ? View.VISIBLE : View.GONE);
            }
        });

        // Initialize AES Authenticate controls
        rgKeyIdAuth = view.findViewById(R.id.rgKeyIdAuth);
        rbKeyId0Auth = view.findViewById(R.id.rbKeyId0Auth);
        rbKeyId1Auth = view.findViewById(R.id.rbKeyId1Auth);
        EtData = view.findViewById(R.id.EtData);
        EtReslutData = view.findViewById(R.id.EtReslutData);
        btnAuthenticate = view.findViewById(R.id.btnAuthenticate);
        btnAuthenticate.setOnClickListener(this);

        // Initialize AES Decode controls
        etAesKey = view.findViewById(R.id.etAesKey);
        etAesData = view.findViewById(R.id.etAesData);
        etCtam1 = view.findViewById(R.id.etCtam1);
        etTrndTam1 = view.findViewById(R.id.etTrndTam1);
        etAesMessage = view.findViewById(R.id.etAesMessage);
        btnDecode = view.findViewById(R.id.btnDecode);
        btnDecode.setOnClickListener(this);

        // Initialize Read/Write/Activate controls
        rgKeyId = view.findViewById(R.id.rgKeyId);
        rbKeyId0 = view.findViewById(R.id.rbKeyId0);
        rbKeyId1 = view.findViewById(R.id.rbKeyId1);
        etRwaData = view.findViewById(R.id.etRwaData);
        btnRead = view.findViewById(R.id.btnRead);
        btnWrite = view.findViewById(R.id.btnWrite);
        btnActivate = view.findViewById(R.id.btnActivate);
        btnRead.setOnClickListener(this);
        btnWrite.setOnClickListener(this);
        btnActivate.setOnClickListener(this);
    }

    @Override
    public void onClick(View view) {
        switch (view.getId()) {
            case R.id.btnAuthenticate:
                try {
                    String strPWD = "00000000"; // Default access password

                    String strData = EtData.getText().toString().trim();
                    if (StringUtils.isEmpty(strData)) {
                        mContext.showToast("data can not be empty");
                        return;
                    } else if (!mContext.vailHexInput(strData)) {
                        mContext.showToast(R.string.rfid_mgs_error_nohex);
                        return;
                    }

                    // Get filter from shared filter area
                    FilterEntity filter = getFilterEntity();

                    // Get KeyId from RadioGroup
                    int keyId = rbKeyId0Auth.isChecked() ? 0 : 1;

                    String result = mContext.mReader.authenticateNxpUcodeDna(strPWD, filter, (byte) keyId, strData);
                    if (result != null) {
                        EtReslutData.setText(result);
                        mContext.showToast("success");
                        mContext.playSound(1);
                    } else {
                        EtReslutData.setText("");
                        mContext.playSound(2);
                        mContext.showToast("fail");
                    }
                } catch (Exception ex) {
                    EtReslutData.setText("");
                    mContext.playSound(2);
                    mContext.showToast(ex.getMessage());
                }
                break;

            case R.id.btnDecode:
                handleAesDecode();
                break;

            case R.id.btnRead:
                handleRead();
                break;

            case R.id.btnWrite:
                handleWrite();
                break;

            case R.id.btnActivate:
                handleActivate();
                break;
        }
    }

    private void handleAesDecode() {
        try {
            String keyHex = etAesKey.getText().toString().trim();
            String dataHex = etAesData.getText().toString().trim();

            if (StringUtils.isEmpty(keyHex)) {
                mContext.showToast("Key cannot be empty");
                return;
            }
            if (StringUtils.isEmpty(dataHex)) {
                mContext.showToast("Data cannot be empty");
                return;
            }

            if (!mContext.vailHexInput(keyHex) || !mContext.vailHexInput(dataHex)) {
                mContext.showToast("Invalid hex format");
                return;
            }
            if (keyHex.length() != 32 || dataHex.length() != 32){
                mContext.showToast("Invalid key or data length.");
                return;
            }
            byte[] keyBytes = hexStringToByteArray(keyHex);
            byte[] dataBytes = hexStringToByteArray(dataHex);

            byte[] decryptedBytes = aesDecrypt(dataBytes, keyBytes);

            if (decryptedBytes.length < 16) {
                mContext.showToast("Decrypted data is not Expected.");
                return;
            }

            byte[] cTam1Bytes = new byte[2];
            byte[] trndBytes = new byte[4];
            byte[] messageBytes = new byte[10];

            System.arraycopy(decryptedBytes, 0, cTam1Bytes, 0, 2);
            System.arraycopy(decryptedBytes, 2, trndBytes, 0, 4);
            System.arraycopy(decryptedBytes, 6, messageBytes, 0, 10);

            String cTam1Hex = byteArrayToHexString(cTam1Bytes);
            String trndHex = byteArrayToHexString(trndBytes);
            String messageHex = byteArrayToHexString(messageBytes);

            etCtam1.setText(cTam1Hex);
            etTrndTam1.setText(trndHex);
            etAesMessage.setText(messageHex);

            mContext.playSound(1);
            mContext.showToast("Decode success");

        } catch (Exception ex) {
            etCtam1.setText("");
            etTrndTam1.setText("");
            etAesMessage.setText("");
            mContext.playSound(2);
            mContext.showToast("Decode failed: " + ex.getMessage());
            Log.e("AES_DECODE", "Error: " + ex.getMessage(), ex);
        }
    }

    private void handleRead() {
        try {
            int keyId = rbKeyId0.isChecked() ? 0 : 1;
            String pwd = "00000000";
            int bank = 0x03;
            int address = keyId == 0 ? 0xC0 : 0xD0;
            int length = 8;

            FilterEntity filter = getFilterEntity();
            String data;

            if (filter != null) {
                data = mContext.mReader.readData(pwd,
                        filter.getFilterBank(),
                        filter.getFilterOffset(),
                        filter.getFilterLength(),
                        filter.getFilterData(),
                        bank,
                        address,
                        length);
            } else {
                data = mContext.mReader.readData(pwd, bank, address, length);
            }

            if (data != null && !data.isEmpty()) {
                etRwaData.setText(data);
                mContext.showToast("Read success");
                mContext.playSound(1);
            } else {
                etRwaData.setText("");
                mContext.showToast("Read failed");
                mContext.playSound(2);
            }
        } catch (Exception ex) {
            etRwaData.setText("");
            mContext.playSound(2);
            mContext.showToast("Read failed: " + ex.getMessage());
        }
    }

    private void handleWrite() {
        try {
            int keyId = rbKeyId0.isChecked() ? 0 : 1;
            String data = etRwaData.getText().toString().trim();

            if (StringUtils.isEmpty(data)) {
                mContext.showToast("Data cannot be empty");
                return;
            }

            if (data.length() != 32) {
                mContext.showToast("Key must be 16 bytes (32 hex characters)");
                return;
            }

            if (!mContext.vailHexInput(data)) {
                mContext.showToast(R.string.rfid_mgs_error_nohex);
                return;
            }

            String pwd = "00000000";
            int bank = 0x03;
            int address = keyId == 0 ? 0xC0 : 0xD0;
            int length = 8;

            FilterEntity filter = getFilterEntity();
            boolean success;

            if (filter != null) {
                success = mContext.mReader.writeData(pwd,
                        filter.getFilterBank(),
                        filter.getFilterOffset(),
                        filter.getFilterLength(),
                        filter.getFilterData(),
                        bank,
                        address,
                        length,
                        data);
            } else {
                success = mContext.mReader.writeData(pwd, bank, address, length, data);
            }

            if (success) {
                mContext.showToast("Write success");
                mContext.playSound(1);
            } else {
                mContext.showToast("Write failed");
                mContext.playSound(2);
            }
        } catch (Exception ex) {
            mContext.playSound(2);
            mContext.showToast("Write failed: " + ex.getMessage());
        }
    }

    private void handleActivate() {
        try {
            int keyId = rbKeyId0.isChecked() ? 0 : 1;
            String pwd = "00000000";
            String activateData = "E200";
            int bank = 0x03;
            int address = keyId == 0 ? 0xC8 : 0xD8;
            int length = 1;

            FilterEntity filter = getFilterEntity();
            boolean success;

            if (filter != null) {
                success = mContext.mReader.writeData(pwd,
                        filter.getFilterBank(),
                        filter.getFilterOffset(),
                        filter.getFilterLength(),
                        filter.getFilterData(),
                        bank,
                        address,
                        length,
                        activateData);
            } else {
                success = mContext.mReader.writeData(pwd, bank, address, length, activateData);
            }

            if (success) {
                mContext.showToast("Activate success");
                mContext.playSound(1);
            } else {
                mContext.showToast("Activate failed");
                mContext.playSound(2);
            }
        } catch (Exception ex) {
            mContext.playSound(2);
            mContext.showToast("Activate failed: " + ex.getMessage());
        }
    }

    private FilterEntity getFilterEntity() {
        FilterEntity filter = null;
        if (cb_filter.isChecked()) {
            try {
                if (etPtr_filter.getText().toString().isEmpty()) {
                    etPtr_filter.setText("0");
                }
                if (etLen_filter.getText().toString().isEmpty()) {
                    mContext.showToast(getString(R.string.uhf_msg_filter_len_not_null));
                    return null;
                }

                int filterPtr = Integer.parseInt(etPtr_filter.getText().toString());
                String filterData = etData_filter.getText().toString();
                int filterCnt = Integer.parseInt(etLen_filter.getText().toString());
                int filterBank = RFIDWithUHFUART.Bank_EPC;

                if (rbEPC_filter.isChecked()) {
                    filterBank = RFIDWithUHFUART.Bank_EPC;
                } else if (rbTID_filter.isChecked()) {
                    filterBank = RFIDWithUHFUART.Bank_TID;
                } else if (rbUser_filter.isChecked()) {
                    filterBank = RFIDWithUHFUART.Bank_USER;
                }

                filter = new FilterEntity(filterBank, filterPtr, filterCnt, filterData);
            } catch (Exception ex) {
                mContext.showToast("Filter error: " + ex.getMessage());
            }
        }
        return filter;
    }

    private byte[] aesDecrypt(byte[] data, byte[] key) throws Exception {
        SecretKeySpec secretKey = new SecretKeySpec(key, "AES");
        Cipher cipher = Cipher.getInstance("AES/ECB/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, secretKey);
        return cipher.doFinal(data);
    }

    private byte[] hexStringToByteArray(String hex) {
        hex = hex.replace(" ", "").toUpperCase();
        int len = hex.length();
        byte[] data = new byte[len / 2];
        for (int i = 0; i < len; i += 2) {
            data[i / 2] = (byte) ((Character.digit(hex.charAt(i), 16) << 4)
                    + Character.digit(hex.charAt(i + 1), 16));
        }
        return data;
    }

    private String byteArrayToHexString(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02X", b));
        }
        return sb.toString();
    }
}
